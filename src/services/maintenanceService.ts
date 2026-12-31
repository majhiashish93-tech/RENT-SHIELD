import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  DbMaintenanceTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketHistoryItem,
  TicketMessage
} from '../types/database';

export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}

/**
 * Generate a unique standardized complaint reference: CMP-YYYYMM-XXXX
 */
export function generateComplaintNumber(): string {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `CMP-${yearMonth}-${randomSuffix}`;
}

/**
 * Upload an optional photo or document attachment to Supabase Storage
 */
export async function uploadComplaintAttachment(
  tenancyId: string,
  file: File
): Promise<{ path: string | null; name: string; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { path: null, name: file.name, error: 'Database not connected' };
  }

  // Validate file size (10MB limit)
  if (file.size > 10 * 1024 * 1024) {
    return { path: null, name: file.name, error: 'Attachment file size exceeds 10MB limit' };
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const storagePath = `${tenancyId}/${Date.now()}_${safeFileName}`;

  try {
    const { data, error } = await supabase.storage
      .from('complaint-attachments')
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      // If complaint-attachments bucket doesn't exist yet, try private rental_documents bucket as fallback
      const fallback = await supabase.storage
        .from('rental_documents')
        .upload(`complaints/${storagePath}`, file, { upsert: false });

      if (fallback.error) {
        return {
          path: null,
          name: file.name,
          error: `Private storage bucket is not ready (${error.message}). Please run the Phase 6 Supabase migration to enable secure attachments.`,
        };
      }
      return { path: `complaints/${storagePath}`, name: file.name, error: null };
    }

    return { path: data.path, name: file.name, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { path: null, name: file.name, error: msg };
  }
}

/**
 * Get an authorized signed URL for a private complaint attachment
 */
export async function getAttachmentSignedUrl(storagePath: string): Promise<string> {
  if (!storagePath) return '';
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://') || storagePath.startsWith('data:')) {
    return storagePath;
  }

  if (!isSupabaseConfigured) return '';

  try {
    const bucket = storagePath.startsWith('complaints/') ? 'rental_documents' : 'complaint-attachments';
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 3600); // 1 hour validity

    if (error || !data?.signedUrl) {
      console.warn('Unable to create authorized signed URL for attachment:', error?.message);
      return '';
    }
    return data.signedUrl;
  } catch (err) {
    console.warn('Exception creating signed URL for attachment:', err);
    return '';
  }
}

/**
 * Fetch full complaint details including status timeline and follow-up messages
 */
export async function fetchComplaintDetails(
  ticketId: string
): Promise<ServiceResponse<DbMaintenanceTicket>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    // 1. Fetch base ticket
    const { data: ticket, error: ticketErr } = await supabase
      .from('maintenance_tickets')
      .select(`
        *,
        tenancy:tenancies(
          id,
          property_id,
          tenant_id,
          landlord_id,
          property:properties(*),
          unit:property_units(*),
          tenant:profiles!tenancies_tenant_id_fkey(*),
          landlord:profiles!tenancies_landlord_id_fkey(*)
        )
      `)
      .eq('id', ticketId)
      .single();

    if (ticketErr || !ticket) {
      return { data: null, error: ticketErr?.message || 'Complaint not found' };
    }

    // 2. Fetch status history
    let history: TicketHistoryItem[] = [];
    const { data: historyRows, error: histErr } = await supabase
      .from('maintenance_ticket_history')
      .select(`
        *,
        changed_by_profile:profiles(*)
      `)
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (!histErr && historyRows) {
      history = historyRows as TicketHistoryItem[];
    } else if (histErr && histErr.code !== 'PGRST205') {
      console.warn('Could not fetch ticket history:', histErr.message);
    }

    // Fallback: If no history exists yet, generate initial entry from ticket created_at
    if (history.length === 0) {
      history = [{
        id: `synth-hist-${ticket.id}`,
        ticket_id: ticket.id,
        previous_status: null,
        new_status: (ticket.status || 'Submitted') as TicketStatus,
        changed_by: null,
        notes: 'Complaint submitted to property management',
        created_at: ticket.created_at || ticket.reported_date,
      }];
      if (ticket.status === 'Resolved') {
        history.push({
          id: `synth-hist-res-${ticket.id}`,
          ticket_id: ticket.id,
          previous_status: 'In Progress',
          new_status: 'Resolved',
          notes: ticket.resolution_notes || ticket.estimated_resolution || 'Work completed and resolved.',
          created_at: ticket.resolved_at || ticket.updated_at || new Date().toISOString(),
        });
      }
    }

    // 3. Fetch conversation messages
    let messages: TicketMessage[] = [];
    const { data: messageRows, error: msgErr } = await supabase
      .from('maintenance_ticket_messages')
      .select(`
        *,
        sender_profile:profiles(*)
      `)
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (!msgErr && messageRows) {
      messages = messageRows as TicketMessage[];
    }

    // If attachment exists on ticket, resolve signed URL
    let attachmentUrl = ticket.attachment_url;
    if (ticket.attachment_path && !attachmentUrl) {
      attachmentUrl = await getAttachmentSignedUrl(ticket.attachment_path);
    }

    const fullTicket: DbMaintenanceTicket = {
      ...ticket,
      attachment_url: attachmentUrl,
      history,
      messages,
    };

    return { data: fullTicket, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Tenant creates a new maintenance complaint with validation and optional attachment
 */
export async function createMaintenanceComplaint(params: {
  tenancyId: string;
  userId: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  attachmentFile?: File | null;
  landlordId?: string;
}): Promise<ServiceResponse<DbMaintenanceTicket>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  if (!params.title.trim()) {
    return { data: null, error: 'Complaint title is required' };
  }
  if (!params.description.trim()) {
    return { data: null, error: 'Complaint description is required' };
  }

  try {
    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;

    if (params.attachmentFile) {
      const uploadRes = await uploadComplaintAttachment(params.tenancyId, params.attachmentFile);
      if (uploadRes.error) {
        return { data: null, error: `Attachment upload failed: ${uploadRes.error}` };
      }
      attachmentPath = uploadRes.path;
      attachmentName = uploadRes.name;
    }

    // Attempt RPC first
    const { data: rpcData, error: rpcErr } = await supabase.rpc('create_maintenance_complaint', {
      p_tenancy_id: params.tenancyId,
      p_title: params.title.trim(),
      p_description: params.description.trim(),
      p_category: params.category,
      p_priority: params.priority,
      p_attachment_path: attachmentPath,
      p_attachment_name: attachmentName,
    });

    if (!rpcErr && rpcData?.success) {
      // Retrieve the newly created ticket
      const { data: createdTicket } = await supabase
        .from('maintenance_tickets')
        .select('*')
        .eq('id', rpcData.ticket_id)
        .single();

      return { data: createdTicket as DbMaintenanceTicket, error: null };
    }

    // Fallback: Direct table operations if RPC not yet created in Supabase
    const ticketNum = generateComplaintNumber();
    const nowIso = new Date().toISOString();

    const insertPayload: Record<string, unknown> = {
      tenancy_id: params.tenancyId,
      ticket_number: ticketNum,
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category,
      priority: params.priority,
      status: 'Submitted',
      reported_date: nowIso,
      estimated_resolution: 'Under review by property management',
      photos_count: attachmentPath ? 1 : 0,
      attachment_path: attachmentPath,
      attachment_name: attachmentName,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let { data: newTicket, error: insertErr } = await supabase
      .from('maintenance_tickets')
      .insert(insertPayload)
      .select()
      .single();

    // Compatibility with pre-Phase-6 schema when migration has not yet been run
    if (insertErr && (insertErr.code === 'PGRST204' || insertErr.message?.includes('attachment_path'))) {
      if (attachmentPath) {
        return {
          data: null,
          error: 'Database schema is missing Phase 6 attachment columns. Please run supabase/migrations/20261029_phase6_maintenance_and_complaints.sql in Supabase SQL Editor.',
        };
      }
      const legacyCategoryMap: Record<string, string> = {
        'Structural Damage': 'Structural',
        'Water': 'Plumbing',
        'Cleaning': 'General',
        'Security': 'General',
        'Other': 'General',
      };
      const legacyRes = await supabase
        .from('maintenance_tickets')
        .insert({
          tenancy_id: params.tenancyId,
          ticket_number: ticketNum,
          title: params.title.trim(),
          description: params.description.trim(),
          category: legacyCategoryMap[params.category] || params.category,
          priority: params.priority,
          status: 'Reported',
          reported_date: nowIso,
          estimated_resolution: 'Under review by property management',
          photos_count: 0,
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select()
        .single();
      newTicket = legacyRes.data;
      insertErr = legacyRes.error;
    }

    if (insertErr && insertErr.code === '23514') {
      return {
        data: null,
        error: 'Database check constraint rejected this category/status. Please run supabase/migrations/20261029_phase6_maintenance_and_complaints.sql in Supabase SQL Editor.',
      };
    }

    if (insertErr || !newTicket) {
      return { data: null, error: insertErr?.message || 'Failed to submit complaint' };
    }

    // Attempt to log initial history
    try {
      await supabase.from('maintenance_ticket_history').insert({
        ticket_id: newTicket.id,
        previous_status: null,
        new_status: 'Submitted',
        changed_by: params.userId,
        notes: 'Maintenance complaint registered by tenant',
        created_at: nowIso,
      });
    } catch {
      // Table might not be migrated yet
    }

    // Notify Landlord
    if (params.landlordId) {
      await supabase.from('notifications').insert({
        user_id: params.landlordId,
        title: `New Maintenance Complaint #${ticketNum}`,
        message: `Tenant registered a ${params.priority} priority complaint for ${params.category}: "${params.title.trim()}".`,
        notification_type: 'maintenance_update',
      });
    }

    // Activity Log
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Maintenance Complaint Filed',
      details: {
        ticket_id: newTicket.id,
        ticket_number: ticketNum,
        title: params.title,
        category: params.category,
        priority: params.priority,
      },
    });

    return { data: newTicket as DbMaintenanceTicket, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Update complaint status (Submitted -> In Progress -> Resolved) with resolution notes
 */
export async function updateComplaintStatus(params: {
  ticketId: string;
  userId: string;
  newStatus: TicketStatus;
  resolutionNotes?: string;
  priority?: TicketPriority;
  ticketNumber?: string;
  tenantId?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database not connected' };
  }

  if (params.newStatus === 'Resolved' && !params.resolutionNotes?.trim()) {
    return { success: false, error: 'Please provide resolution notes before marking complaint as Resolved' };
  }

  try {
    // Attempt RPC first
    const { data: rpcData, error: rpcErr } = await supabase.rpc('update_maintenance_ticket_status_v2', {
      p_ticket_id: params.ticketId,
      p_new_status: params.newStatus,
      p_resolution_notes: params.resolutionNotes?.trim() || null,
      p_priority: params.priority || null,
    });

    if (!rpcErr && rpcData?.success) {
      return { success: true };
    }

    // Fallback direct table update
    const nowIso = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      status: params.newStatus,
      updated_at: nowIso,
    };
    if (params.priority) updatePayload.priority = params.priority;
    if (params.resolutionNotes) {
      updatePayload.resolution_notes = params.resolutionNotes.trim();
      updatePayload.estimated_resolution = params.resolutionNotes.trim();
    }
    if (params.newStatus === 'Resolved') {
      updatePayload.resolved_at = nowIso;
    }

    let { error: updateErr } = await supabase
      .from('maintenance_tickets')
      .update(updatePayload)
      .eq('id', params.ticketId);

    // Retry without Phase 6 columns on legacy unmigrated schema
    if (updateErr && updateErr.code === 'PGRST204') {
      const legacyPayload: Record<string, unknown> = {
        status: params.newStatus,
        updated_at: nowIso,
      };
      if (params.priority) legacyPayload.priority = params.priority;
      if (params.resolutionNotes) legacyPayload.estimated_resolution = params.resolutionNotes.trim();
      const legacyRes = await supabase
        .from('maintenance_tickets')
        .update(legacyPayload)
        .eq('id', params.ticketId);
      updateErr = legacyRes.error;
    }

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    // Record history
    try {
      await supabase.from('maintenance_ticket_history').insert({
        ticket_id: params.ticketId,
        new_status: params.newStatus,
        changed_by: params.userId,
        notes: params.resolutionNotes?.trim() || `Status updated to ${params.newStatus}`,
        created_at: nowIso,
      });
    } catch {
      // Table may not exist yet
    }

    // Notify tenant
    if (params.tenantId) {
      await supabase.from('notifications').insert({
        user_id: params.tenantId,
        title: `Complaint #${params.ticketNumber || params.ticketId.slice(0, 8)} Updated`,
        message: `Your complaint status has been updated to "${params.newStatus}". ${params.resolutionNotes || ''}`,
        notification_type: 'maintenance_update',
      });
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

/**
 * Tenant reopens a resolved complaint if the problem reoccurs
 */
export async function reopenComplaint(params: {
  ticketId: string;
  userId: string;
  reopenReason: string;
  ticketNumber?: string;
  landlordId?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database not connected' };
  }

  if (!params.reopenReason.trim()) {
    return { success: false, error: 'Please explain why this complaint is being reopened' };
  }

  try {
    // Attempt RPC first
    const { data: rpcData, error: rpcErr } = await supabase.rpc('reopen_maintenance_complaint', {
      p_ticket_id: params.ticketId,
      p_reopen_reason: params.reopenReason.trim(),
    });

    if (!rpcErr && rpcData?.success) {
      return { success: true };
    }

    // Fallback direct table update
    const nowIso = new Date().toISOString();
    const { error: updateErr } = await supabase
      .from('maintenance_tickets')
      .update({
        status: 'Reopened',
        reopened_at: nowIso,
        reopened_reason: params.reopenReason.trim(),
        estimated_resolution: `Reopened: ${params.reopenReason.trim()}`,
        updated_at: nowIso,
      })
      .eq('id', params.ticketId);

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    try {
      await supabase.from('maintenance_ticket_history').insert({
        ticket_id: params.ticketId,
        previous_status: 'Resolved',
        new_status: 'Reopened',
        changed_by: params.userId,
        notes: `Complaint reopened by tenant: ${params.reopenReason.trim()}`,
        created_at: nowIso,
      });
    } catch {
      // Table may not exist yet
    }

    if (params.landlordId) {
      await supabase.from('notifications').insert({
        user_id: params.landlordId,
        title: `Complaint #${params.ticketNumber || params.ticketId.slice(0, 8)} Reopened`,
        message: `Tenant reopened complaint #${params.ticketNumber || params.ticketId.slice(0, 8)}. Reason: ${params.reopenReason.trim()}`,
        notification_type: 'maintenance_update',
      });
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

/**
 * Add a follow-up message to a maintenance ticket thread
 */
export async function addTicketMessage(params: {
  ticketId: string;
  senderId: string;
  senderRole: 'tenant' | 'landlord' | 'admin';
  message: string;
  attachmentFile?: File | null;
  tenancyId?: string;
  recipientUserId?: string;
  ticketNumber?: string;
}): Promise<ServiceResponse<TicketMessage>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  if (!params.message.trim()) {
    return { data: null, error: 'Message cannot be empty' };
  }

  try {
    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;

    if (params.attachmentFile && params.tenancyId) {
      const uploadRes = await uploadComplaintAttachment(params.tenancyId, params.attachmentFile);
      if (uploadRes.error) {
        return { data: null, error: `Attachment upload failed: ${uploadRes.error}` };
      }
      attachmentPath = uploadRes.path;
      attachmentName = uploadRes.name;
    }

    // Try RPC first
    const { data: rpcData, error: rpcErr } = await supabase.rpc('add_maintenance_ticket_message', {
      p_ticket_id: params.ticketId,
      p_message: params.message.trim(),
      p_attachment_path: attachmentPath,
      p_attachment_name: attachmentName,
    });

    if (!rpcErr && rpcData?.success) {
      const { data: insertedMsg } = await supabase
        .from('maintenance_ticket_messages')
        .select('*, sender_profile:profiles(*)')
        .eq('id', rpcData.message_id)
        .single();

      return { data: insertedMsg as TicketMessage, error: null };
    }

    // Fallback direct insert
    const nowIso = new Date().toISOString();
    const { data: msgRow, error: insertErr } = await supabase
      .from('maintenance_ticket_messages')
      .insert({
        ticket_id: params.ticketId,
        sender_id: params.senderId,
        sender_role: params.senderRole,
        message: params.message.trim(),
        attachment_path: attachmentPath,
        attachment_name: attachmentName,
        created_at: nowIso,
      })
      .select('*, sender_profile:profiles(*)')
      .single();

    if (insertErr || !msgRow) {
      return { data: null, error: insertErr?.message || 'Failed to post message' };
    }

    // Touch ticket updated_at
    await supabase
      .from('maintenance_tickets')
      .update({ updated_at: nowIso })
      .eq('id', params.ticketId);

    // Notify other party
    if (params.recipientUserId) {
      await supabase.from('notifications').insert({
        user_id: params.recipientUserId,
        title: `New Reply on Ticket #${params.ticketNumber || params.ticketId.slice(0, 8)}`,
        message: `${params.senderRole.toUpperCase()} says: "${params.message.slice(0, 80)}${params.message.length > 80 ? '...' : ''}"`,
        notification_type: 'maintenance_update',
      });
    }

    return { data: msgRow as TicketMessage, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Subscribe to realtime updates for a maintenance ticket
 */
export function subscribeToTicketUpdates(
  ticketId: string,
  onUpdate: () => void
): () => void {
  if (!isSupabaseConfigured) return () => {};

  const channel = supabase
    .channel(`ticket-${ticketId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'maintenance_tickets',
        filter: `id=eq.${ticketId}`,
      },
      () => onUpdate()
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'maintenance_ticket_messages',
        filter: `ticket_id=eq.${ticketId}`,
      },
      () => onUpdate()
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'maintenance_ticket_history',
        filter: `ticket_id=eq.${ticketId}`,
      },
      () => onUpdate()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
