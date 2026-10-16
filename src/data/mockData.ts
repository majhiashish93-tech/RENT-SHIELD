import type { 
  ProblemSolutionItem, 
  FeatureItem, 
  WorkflowStep, 
  MaintenanceTicket, 
  RentRecord, 
  RentalDocument 
} from '../types';

export const PROBLEM_SOLUTIONS: ProblemSolutionItem[] = [
  {
    icon: 'ReceiptText',
    problem: {
      title: 'Disputed Payments & Lost Paper Slips',
      description: 'Tenants pay rent across mismatched apps or cash transfers with zero shared record, leading to awkward confusion at month-end.',
      painPoint: '64% of renters face payment verification delays'
    },
    solution: {
      title: 'Automated Dual-Signed Rent Ledgers',
      description: 'Instant digital transaction timestamps, auto-generated PDF receipts, and synchronized tenant-landlord balances.',
      benefit: 'Immediate receipt & mutual audit trail'
    }
  },
  {
    icon: 'Zap',
    problem: {
      title: 'Utility Bill Splitting Chaos',
      description: 'Electricity, water, and gas bills arrive at irregular dates. Roommates and tenants argue over who pays what share.',
      painPoint: 'Unclear sub-meter math and awkward reminders'
    },
    solution: {
      title: 'Itemized Utility Split & Proofs',
      description: 'Upload original utility invoices, configure custom or per-occupant splits, and track who has settled their portion in real time.',
      benefit: 'Zero confusion, verifiable bills'
    }
  },
  {
    icon: 'ShieldAlert',
    problem: {
      title: 'Unfair Security Deposit Deductions',
      description: 'Without documented move-in inspections, move-out deductions turn into bitter disputes over pre-existing wear and tear.',
      painPoint: 'Top #1 rental conflict in civil disputes'
    },
    solution: {
      title: 'Deposit Shield & Inspection Vault',
      description: 'Timestamped photographic move-in/move-out condition logs with mutual sign-off before deposit return calculation.',
      benefit: 'Clear evidence-based deposit refunding'
    }
  },
  {
    icon: 'Wrench',
    problem: {
      title: 'Complaints Lost in Messaging Threads',
      description: 'Leaking pipes, broken geysers, or HVAC failures get buried in chat messages without deadlines, priorities, or accountability.',
      painPoint: 'Average 12 days delay in maintenance responses'
    },
    solution: {
      title: 'Structured Maintenance Ticketing',
      description: 'Logged tickets with severity flags, photo evidence, technician dispatch updates, and completion timestamps.',
      benefit: 'Full status transparency from report to fix'
    }
  }
];

export const CORE_FEATURES: FeatureItem[] = [
  {
    id: 'rent-tracking',
    title: 'Rent Tracking & Dual Ledgers',
    tagline: 'Transparent balance updates with zero ambiguity',
    description: 'Keep a synchronized financial ledger that records rent due dates, partial payments, payment methods, and automated confirmation receipts.',
    iconName: 'CreditCard',
    sampleMetric: '100% receipt capture',
    badge: 'Core Engine',
    highlights: [
      'Automated digital rent slips with unique verification hashes',
      'Partial and split payment allocation',
      'Dual-party ledger sync prevents retrospective edits'
    ]
  },
  {
    id: 'utility-bills',
    title: 'Utility Bills & Split Manager',
    tagline: 'Itemized water, electric & gas splits with invoices attached',
    description: 'Upload original municipal or utility bills. The system calculates per-room or per-tenant portions and tracks settlement status.',
    iconName: 'Zap',
    sampleMetric: 'Under 30s split setup',
    badge: 'Smart Splitting',
    highlights: [
      'Original invoice attachments accessible to all occupants',
      'Custom formulas (equal split, occupancy days, sub-meter readings)',
      'Direct link to monthly consolidated billing'
    ]
  },
  {
    id: 'security-deposit',
    title: 'Security Deposit Audit Records',
    tagline: 'Dispute prevention through timestamped condition archives',
    description: 'Document initial deposit amounts, agreed escrow terms, and itemize any agreed wear-and-tear or repair deductions with photo proof.',
    iconName: 'ShieldCheck',
    sampleMetric: 'Zero surprise deductions',
    badge: 'Protection',
    highlights: [
      'Pre-move-in condition photo logging with date stamps',
      'Pre-agreed deduction policies and itemized receipts',
      'Clear calculation breakdown before offboarding'
    ]
  },
  {
    id: 'maintenance-tracking',
    title: 'Maintenance & Complaint Desk',
    tagline: 'Ticketing system replacing chaotic text messages',
    description: 'Tenants submit repair tickets with photos and priority levels. Landlords update status, assign technicians, and close with verification.',
    iconName: 'Wrench',
    sampleMetric: 'Avg resolution in 48 hrs',
    badge: 'Ticketing',
    highlights: [
      'Photo and video upload for fast diagnostics',
      'Urgency ratings (Emergency, High, Routine)',
      'Activity log tracking when repairs are scheduled and finished'
    ]
  },
  {
    id: 'rental-documents',
    title: 'Rental Document Vault',
    tagline: 'Lease agreements, ID proofs, and addendums in one place',
    description: 'A cloud vault keeping registered rental agreements, inventory checklists, landlord NOCs, and police verification forms accessible 24/7.',
    iconName: 'FileText',
    sampleMetric: '256-bit encrypted storage',
    badge: 'Vault',
    highlights: [
      'Centralized repository for both tenant and landlord',
      'Renewal expiry reminders 60 & 30 days prior',
      'Downloadable compliance and verification packets'
    ]
  },
  {
    id: 'payment-reminders',
    title: 'Payment & Grace Reminders',
    tagline: 'Respectful, automated alerts that protect good relationships',
    description: 'Set polite recurring notifications before rent or utility deadlines so neither party has to feel uncomfortable asking for money.',
    iconName: 'BellRing',
    sampleMetric: '98% on-time settlements',
    badge: 'Automation',
    highlights: [
      'Multi-channel reminders (Email, SMS & Dashboard alerts)',
      'Configurable grace period countdowns',
      'One-click payment acknowledgement'
    ]
  }
];

export const TENANT_WORKFLOW: WorkflowStep[] = [
  {
    stepNumber: '01',
    title: 'Join Your Rented Property',
    description: 'Accept an invitation code from your landlord or request linking to your apartment unit in under 2 minutes.',
    detail: 'Review verified lease terms, monthly base rent, and deposit figures upfront.',
    icon: 'Home'
  },
  {
    stepNumber: '02',
    title: 'Pay Rent & Split Utility Bills',
    description: 'Receive verified breakdown notifications. Pay your rent and utility share with instant dual-stamped digital receipts.',
    detail: 'Never lose proof of payment or argue over electricity and water splits.',
    icon: 'Receipt'
  },
  {
    stepNumber: '03',
    title: 'Report Issues With Photos',
    description: 'When a faucet leaks or an appliance fails, submit a ticket with photos and track repairs in real time.',
    detail: 'No lost chats or forgotten promises — every stage is logged transparently.',
    icon: 'Clock'
  },
  {
    stepNumber: '04',
    title: 'Protected Deposit & Peace of Mind',
    description: 'Refer back to your initial move-in condition checklist when moving out to guarantee fair deposit refunding.',
    detail: 'All documents, receipts, and condition reports stay in your personal exportable archive.',
    icon: 'ShieldCheck'
  }
];

export const LANDLORD_WORKFLOW: WorkflowStep[] = [
  {
    stepNumber: '01',
    title: 'Register Units & Add Lease Terms',
    description: 'Create your rental units, enter payment terms, attach the signed lease, and invite your tenants.',
    detail: 'Setup customized utility split rules and deposit security parameters effortlessly.',
    icon: 'Building2'
  },
  {
    stepNumber: '02',
    title: 'Automate Billing & Rent Collection',
    description: 'System automatically notifies tenants, tracks incoming transfers, and issues tamper-resistant receipts.',
    detail: 'View overall occupancy, pending dues, and utility settlements across all properties.',
    icon: 'CheckCircle'
  },
  {
    stepNumber: '03',
    title: 'Manage Complaints & Assign Fixes',
    description: 'Receive structured repair requests with photos. Update progress status and record contractor invoices.',
    detail: 'Prevent small maintenance oversights from causing costly property damage.',
    icon: 'Tool'
  },
  {
    stepNumber: '04',
    title: 'Streamlined Move-Out Offboarding',
    description: 'Compare current property conditions against move-in photographic records for smooth deposit release.',
    detail: 'Dramatically reduce friction and maintain professional, positive tenant relationships.',
    icon: 'Smile'
  }
];

export const SAMPLE_RENT_RECORDS: RentRecord[] = [
  {
    month: 'October 2026',
    rentAmount: 22500,
    utilityAmount: 1850,
    total: 24350,
    dueDate: 'Oct 05, 2026',
    status: 'Paid',
    receiptId: 'RSH-2026-10-9421',
    paymentMethod: 'UPI / IMPS Transfer'
  },
  {
    month: 'November 2026',
    rentAmount: 22500,
    utilityAmount: 1650,
    total: 24150,
    dueDate: 'Nov 05, 2026',
    status: 'Paid',
    receiptId: 'RSH-2026-11-0318',
    paymentMethod: 'Direct Portal Settlement'
  },
  {
    month: 'December 2026',
    rentAmount: 22500,
    utilityAmount: 1950,
    total: 24450,
    dueDate: 'Dec 05, 2026',
    status: 'Upcoming',
    receiptId: 'Pending Invoice',
    paymentMethod: 'Auto-Debit / UPI Mandate'
  }
];

export const SAMPLE_TICKETS: MaintenanceTicket[] = [
  {
    id: 'TICK-8042',
    unit: 'Apt 4B - Oakwood Manor',
    title: 'Under-sink kitchen drain slow drainage',
    category: 'Plumbing',
    status: 'In Progress',
    priority: 'Medium',
    dateReported: 'Oct 12, 2026',
    estimatedResolution: 'Oct 15, 2026',
    photosCount: 2
  },
  {
    id: 'TICK-8039',
    unit: 'Apt 4B - Oakwood Manor',
    title: 'HVAC primary filter annual replacement',
    category: 'HVAC',
    status: 'Resolved',
    priority: 'Low',
    dateReported: 'Sep 28, 2026',
    estimatedResolution: 'Completed Sep 30',
    photosCount: 1
  },
  {
    id: 'TICK-8021',
    unit: 'Apt 4B - Oakwood Manor',
    title: 'Balcony door latch loose screw repair',
    category: 'General',
    status: 'Resolved',
    priority: 'Low',
    dateReported: 'Sep 10, 2026',
    estimatedResolution: 'Completed Sep 11',
    photosCount: 1
  }
];

export const SAMPLE_DOCUMENTS: RentalDocument[] = [
  {
    id: 'DOC-101',
    name: 'Residential_Tenancy_Agreement_2026.pdf',
    category: 'Lease Agreement',
    fileSize: '3.4 MB',
    uploadDate: 'Jan 15, 2026',
    parties: ['Elena Rostova (Tenant)', 'Marcus Vance (Owner)'],
    isVerified: true
  },
  {
    id: 'DOC-102',
    name: 'MoveIn_Condition_Inspection_Report.pdf',
    category: 'Inspection Report',
    fileSize: '8.1 MB (24 Photos attached)',
    uploadDate: 'Feb 01, 2026',
    parties: ['Joint Sign-off'],
    isVerified: true
  },
  {
    id: 'DOC-103',
    name: 'Security_Deposit_Custody_Receipt.pdf',
    category: 'Deposit Receipt',
    fileSize: '1.2 MB',
    uploadDate: 'Feb 01, 2026',
    parties: ['Escrow Ledger Confirmation'],
    isVerified: true
  }
];

export const TESTIMONIALS = [
  {
    quote: "RentShield ended five years of messy WhatsApp arguments over utility bills. Our tenants see exactly what the electric bill was and their individual share, so everyone pays without questioning.",
    author: "David Sterling",
    role: "Landlord managing 8 suburban units",
    rating: 5,
    verifiedRole: "Verified Landlord"
  },
  {
    quote: "As a tenant, getting a digital receipt within seconds of paying rent gave me tremendous peace of mind. And having the move-in inspection photos saved permanently means no deposit stress when I leave.",
    author: "Sarah Lin",
    role: "Tenant at The Grandview Apartments",
    rating: 5,
    verifiedRole: "Verified Tenant"
  },
  {
    quote: "The maintenance ticketing system alone is worth it. When my hot water went out, I attached a 10-second video and the landlord assigned a plumber that afternoon with clear updates on the dashboard.",
    author: "Devon Reynolds",
    role: "Tenant & Software Consultant",
    rating: 5,
    verifiedRole: "Verified Tenant"
  }
];
