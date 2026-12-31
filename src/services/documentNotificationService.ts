import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  DbDocumentType,
  DbRentalDocument,
  NotificationItem,
  ReminderRunSummary,
} from '../types';

export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}

export const RENTAL_DOCUMENTS_BUCKET = 'rental-documents';
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const DOCUMENT_SIGNED_URL_TTL_SECONDS = 600; // 10 minutes short-lived signed URL

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.doc',
  '.docx',
  '.txt',
] as const;

const HISTORICAL_DOCUMENT_TYPES = new Set<DbDocumentType>([
  'lease_agreement',
  'rent_receipt',
  'utility_bill',
  'move_in_inspection',
  'id_verification',
]);

export function isHistoricalDocumentType(docType: DbDocumentType): boolean {
  return HISTORICAL_DOCUMENT_TYPES.has(docType);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function mapDocTypeToCategory(
  docType: DbDocumentType
): 'Lease Agreement' | 'Rent Receipt' | 'Inspection Report' | 'Deposit Receipt' | 'Utility Bill' | 'ID Verification' | 'Other' {
  switch (docType) {
    case 'lease_agreement':
      return 'Lease Agreement';
    case 'rent_receipt':
      return 'Rent Receipt';
    case 'move_in_inspection':
      return 'Inspection Report';
    case 'utility_bill':
      return 'Utility Bill';
    case 'id_verification':
      return 'ID Verification';
    default:
      return 'Other';
  }
}

export function validateRentalDocumentFile(file: File | null | undefined): string | null {
  if (!file) {
    return 'Please select a file to upload.';
  }
  if (file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return `File exceeds the maximum allowed size of ${formatFileSize(MAX_DOCUMENT_SIZE_BYTES)}.`;
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_DOCUMENT_EXTENSIONS.some(ext => lowerName.endsWith(ext));
  const hasAllowedMime =
    file.type && (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type);

  if (!hasAllowedMime && !hasAllowedExt) {
    return 'Unsupported file type. Allowed formats: PDF, JPG, PNG, WEBP, DOC, DOCX, or TXT.';
  }

  return null;
}

function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
}

/**
 * Upload a real rental document to private Supabase Storage and store metadata in PostgreSQL.
 * Rolls back the uploaded storage object if the database insert fails.
 */
export async function uploadPrivateRentalDocument(params: {
  tenancyId: string;
  propertyId?: string | null;
  uploadedBy: string;
  recipientUserId?: string | null;
  name: string;
  documentType: DbDocumentType;
  file: File;
  notes?: string;
}): Promise<ServiceResponse<DbRentalDocument>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database is not connected.' };
  }

  const cleanTitle = params.name.trim();
  if (!cleanTitle) {
    return { data: null, error: 'Please provide a document title.' };
  }

  const fileError = validateRentalDocumentFile(params.file);
  if (fileError) {
    return { data: null, error: fileError };
  }

  const safeName = sanitizeFilename(params.file.name);
  const storagePath = `${params.tenancyId}/${Date.now()}_${safeName}`;
  const formattedSize = formatFileSize(params.file.size);

  // 1. Upload binary to private Supabase Storage bucket
  const { data: uploadData, error: uploadErr } = await supabase.storage
    .from(RENTAL_DOCUMENTS_BUCKET)
    .upload(storagePath, params.file, {
      cacheControl: '3600',
      contentType: params.file.type || undefined,
      upsert: false,
    });

  if (uploadErr || !uploadData?.path) {
    const rawMsg = uploadErr?.message || 'Storage upload failed.';
    if (rawMsg.toLowerCase().includes('bucket') && rawMsg.toLowerCase().includes('not found')) {
      return {
        data: null,
        error:
          'Private bucket "rental-documents" is not created yet. Run supabase/migrations/20261228_phase7_documents_notifications_reminders.sql in Supabase SQL Editor.',
      };
    }
    return { data: null, error: `Upload failed: ${rawMsg}` };
  }

  const finalPath = uploadData.path;

  // 2. Insert metadata into public.rental_documents
  const fullPayload = {
    tenancy_id: params.tenancyId,
    property_id: params.propertyId || null,
    uploaded_by: params.uploadedBy,
    name: cleanTitle,
    original_filename: params.file.name,
    document_type: params.documentType,
    storage_path: finalPath,
    mime_type: params.file.type || null,
    file_size: formattedSize,
    file_size_bytes: params.file.size,
    notes: params.notes?.trim() || null,
    is_verified: false,
    is_archived: false,
    metadata: {
      bucket: RENTAL_DOCUMENTS_BUCKET,
      uploaded_from: 'web_portal',
    },
  };

  let { data: docRow, error: dbErr } = await supabase
    .from('rental_documents')
    .insert(fullPayload)
    .select()
    .single();

  // Compatibility fallback if Phase 7 columns aren't migrated yet
  if (dbErr && dbErr.code === 'PGRST204') {
    const legacyRes = await supabase
      .from('rental_documents')
      .insert({
        tenancy_id: params.tenancyId,
        name: cleanTitle,
        document_type: params.documentType,
        storage_path: finalPath,
        file_size: formattedSize,
        is_verified: false,
        metadata: {
          bucket: RENTAL_DOCUMENTS_BUCKET,
          original_filename: params.file.name,
          mime_type: params.file.type || null,
          file_size_bytes: params.file.size,
          uploaded_by: params.uploadedBy,
          notes: params.notes?.trim() || null,
        },
      })
      .select()
      .single();
    docRow = legacyRes.data;
    dbErr = legacyRes.error;
  }

  if (dbErr || !docRow) {
    // Roll back private storage object so no orphaned file remains
    await supabase.storage.from(RENTAL_DOCUMENTS_BUCKET).remove([finalPath]);
    return { data: null, error: `Failed to save document metadata: ${dbErr?.message || 'Unknown error'}` };
  }

  // 3. Log audit trail (no sensitive filenames/PII dumped unnecessarily)
  await supabase.from('activity_logs').insert({
    user_id: params.uploadedBy,
    tenancy_id: params.tenancyId,
    action: 'Document Uploaded',
    details: {
      document_id: docRow.id,
      document_type: params.documentType,
      file_size: formattedSize,
    },
  });

  // 4. Notify authorized counterparty (do not leak private details)
  if (params.recipientUserId && params.recipientUserId !== params.uploadedBy) {
    const label = mapDocTypeToCategory(params.documentType);
    const baseNotif = {
      user_id: params.recipientUserId,
      title: `New ${label} Uploaded`,
      message: `A new ${label.toLowerCase()} record has been added to your tenancy document vault.`,
      notification_type: 'document_uploaded',
      read_status: false,
    };
    const { error: notifErr } = await supabase.from('notifications').insert({
      ...baseNotif,
      tenancy_id: params.tenancyId,
      link_tab: 'documents',
      entity_type: 'rental_document',
      entity_id: String(docRow.id),
    });
    if (notifErr && notifErr.code === 'PGRST204') {
      await supabase.from('notifications').insert(baseNotif);
    }
  }

  return { data: docRow as DbRentalDocument, error: null };
}

/**
 * Generate a short-lived authorized signed URL for a private rental document.
 * NEVER uses getPublicUrl() or exposes private file paths as public URLs.
 */
export async function getDocumentSignedUrl(
  storagePath: string,
  expiresInSeconds: number = DOCUMENT_SIGNED_URL_TTL_SECONDS
): Promise<ServiceResponse<string>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database is not connected.' };
  }
  if (!storagePath || storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return { data: null, error: 'Invalid private storage path.' };
  }

  const safeTtl = Math.min(Math.max(expiresInSeconds, 60), 900); // clamp between 1 min and 15 min

  try {
    const { data, error } = await supabase.storage
      .from(RENTAL_DOCUMENTS_BUCKET)
      .createSignedUrl(storagePath, safeTtl);

    if (error || !data?.signedUrl) {
      return {
        data: null,
        error: error?.message || 'Unable to generate authorized download link for this document.',
      };
    }

    return { data: data.signedUrl, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Archive or restore a document while preserving historical rental records.
 */
export async function archiveRentalDocument(
  documentId: string,
  archived: boolean
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const { data: rpcData, error: rpcErr } = await supabase.rpc('set_rental_document_archived', {
    p_document_id: documentId,
    p_archived: archived,
  });

  if (!rpcErr && rpcData?.success) {
    return { success: true };
  }

  if (rpcErr && rpcErr.code !== '42883' && rpcErr.code !== 'PGRST202') {
    return { success: false, error: rpcErr.message };
  }

  // Fallback direct update when RPC migration is not yet applied
  const { error: updateErr } = await supabase
    .from('rental_documents')
    .update({
      is_archived: archived,
      archived_at: archived ? new Date().toISOString() : null,
    })
    .eq('id', documentId);

  if (updateErr) {
    if (updateErr.code === 'PGRST204') {
      return {
        success: false,
        error:
          'Document archival requires the Phase 7 migration (supabase/migrations/20261228_phase7_documents_notifications_reminders.sql).',
      };
    }
    return { success: false, error: updateErr.message };
  }

  return { success: true };
}

/**
 * Delete a non-historical document ('other'). Historical records are protected and must be archived.
 */
export async function deleteNonHistoricalDocument(
  doc: Pick<DbRentalDocument, 'id' | 'document_type' | 'storage_path'>
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  if (isHistoricalDocumentType(doc.document_type)) {
    return {
      success: false,
      error:
        'Historical rental records (agreements, receipts, utility bills, inspections, IDs) cannot be permanently deleted. Archive the document instead to preserve the audit trail.',
    };
  }

  const { error: dbErr } = await supabase
    .from('rental_documents')
    .delete()
    .eq('id', doc.id);

  if (dbErr) {
    return { success: false, error: dbErr.message };
  }

  if (doc.storage_path) {
    await supabase.storage.from(RENTAL_DOCUMENTS_BUCKET).remove([doc.storage_path]);
  }

  return { success: true };
}

// ====================================================================
// IN-APP NOTIFICATIONS & AUTOMATED REMINDERS
// ====================================================================

export async function fetchUserNotifications(
  userId: string,
  limit = 50
): Promise<ServiceResponse<NotificationItem[]>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database is not connected.' };
  }

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data as NotificationItem[]) || [], error: null };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
  isRead: boolean
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const updatePayload: Record<string, unknown> = {
    read_status: isRead,
  };
  if (isRead) {
    updatePayload.read_at = new Date().toISOString();
  } else {
    updatePayload.read_at = null;
  }

  let { error } = await supabase
    .from('notifications')
    .update(updatePayload)
    .eq('id', notificationId)
    .eq('user_id', userId);

  // Fallback if read_at column is not migrated yet
  if (error && error.code === 'PGRST204') {
    const legacyRes = await supabase
      .from('notifications')
      .update({ read_status: isRead })
      .eq('id', notificationId)
      .eq('user_id', userId);
    error = legacyRes.error;
  }

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function markAllNotificationsRead(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const { data: rpcData, error: rpcErr } = await supabase.rpc('mark_all_notifications_read');
  if (!rpcErr && rpcData?.success) {
    return { success: true };
  }

  const { error } = await supabase
    .from('notifications')
    .update({ read_status: true })
    .eq('user_id', userId)
    .eq('read_status', false);

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export function subscribeToNotifications(
  userId: string,
  onChange: () => void
): () => void {
  if (!isSupabaseConfigured || !userId) return () => {};

  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      () => onChange()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Run timezone-aware, deduplicated in-app payment reminders for the caller's authorized tenancy/ies.
 * Returns an honest error if the Phase 7 RPC migration has not yet been applied.
 */
export async function runPaymentReminders(
  tenancyId?: string | null
): Promise<ServiceResponse<ReminderRunSummary>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database is not connected.' };
  }

  const { data, error } = await supabase.rpc('generate_due_reminders', {
    p_tenancy_id: tenancyId || null,
  });

  if (error) {
    if (error.code === '42883' || error.code === 'PGRST202') {
      return {
        data: null,
        error:
          'Automated reminder RPC is not yet installed. Run supabase/migrations/20261228_phase7_documents_notifications_reminders.sql in Supabase SQL Editor.',
      };
    }
    return { data: null, error: error.message };
  }

  return {
    data: {
      success: Boolean(data?.success),
      created: Number(data?.created || 0),
      skipped_paid: Number(data?.skipped_paid || 0),
      skipped_duplicate: Number(data?.skipped_duplicate || 0),
      failed: Number(data?.failed || 0),
    },
    error: null,
  };
}
