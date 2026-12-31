export type UserRole = 'tenant' | 'landlord';

export interface NavItem {
  label: string;
  href: string;
}

export interface FeatureItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  iconName: string;
  highlights: string[];
  sampleMetric: string;
  badge?: string;
}

export interface ProblemSolutionItem {
  problem: {
    title: string;
    description: string;
    painPoint: string;
  };
  solution: {
    title: string;
    description: string;
    benefit: string;
  };
  icon: string;
}

export interface WorkflowStep {
  stepNumber: string;
  title: string;
  description: string;
  detail: string;
  icon: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  subtext: string;
  trend?: string;
  type?: 'positive' | 'neutral' | 'urgent';
}

export type TicketCategory = 
  | 'Plumbing' 
  | 'Electrical' 
  | 'Water' 
  | 'Cleaning' 
  | 'Structural Damage' 
  | 'Security' 
  | 'Appliance' 
  | 'HVAC' 
  | 'General' 
  | 'Other';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Submitted' | 'Reported' | 'In Progress' | 'Resolved' | 'Reopened';

export interface MaintenanceTicket {
  id: string;
  unit: string;
  title: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  dateReported: string;
  estimatedResolution: string;
  photosCount: number;
  attachmentUrl?: string;
  attachmentName?: string;
  notes?: string;
}

export interface RentRecord {
  id?: string;
  month: string;
  rentAmount: number;
  utilityAmount: number;
  total: number;
  dueDate: string;
  status: 'Paid' | 'Upcoming' | 'Overdue' | 'Partially Paid';
  receiptId: string;
  paymentMethod: string;
  propertyName?: string;
  unitNumber?: string;
  address?: string;
  tenantName?: string;
  tenantEmail?: string;
  landlordName?: string;
  landlordEmail?: string;
  paymentDate?: string;
  transactionRef?: string;
  notes?: string;
  recordedBy?: string;
  isReversal?: boolean;
}

export interface RentalDocument {
  id: string;
  name: string;
  category: 'Lease Agreement' | 'Rent Receipt' | 'Inspection Report' | 'Deposit Receipt' | 'Utility Bill' | 'ID Verification' | 'Other';
  fileSize: string;
  uploadDate: string;
  parties: string[];
  isVerified: boolean;
  storagePath?: string;
  mimeType?: string | null;
  originalFilename?: string | null;
  isArchived?: boolean;
  notes?: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
}

export type AuthMode = 'login' | 'signup' | 'forgot-password' | 'reset-password';

export type RoutePath = '/' | '/dashboard/tenant' | '/dashboard/landlord' | '/reset-password' | '/invite';

export * from './database';


