import type { RoleName } from "@/lib/auth/permissions";
import type { FloorName, RoomCategorySlug } from "@/lib/data/tewu-rooms";

export interface UserRecord {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: RoleName;
  passwordHash: string;
  mfaEnabled: boolean;
  status: "active" | "suspended";
  createdAt: string;
}

export type StudentGender = "male" | "female";

export interface StudentRecord {
  id: string;
  userId: string;
  fullName: string;
  gender: StudentGender;
  institutionId: string;
  institutionName: string;
  programme: string;
  level: string;
  studentNumber: string;
  dateOfBirth: string;
  isMinor: boolean;
  emergencyContactName: string;
  emergencyContactPhone: string;
  nextOfKin: string;
  guardianName?: string;
  guardianPhone?: string;
  documentsVerified: boolean;
  documentsUploaded: string[];
}

export type BookingStatus =
  | "draft"
  | "submitted"
  | "needs_info"
  | "quote_requested"
  | "quoted"
  | "paid_confirmed"
  | "approved"
  | "rejected"
  | "confirmed"
  | "allocated"
  | "lapsed"
  | "cancelled"
  | "active"
  | "completed";

export type BookingFlowType = "quote" | "direct";

export interface BookingRecord {
  id: string;
  bookingNo: string;
  flowType?: BookingFlowType;
  quoteNo?: string;
  quotedAmountPesewas?: number;
  quoteNote?: string;
  quoteSentAt?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  paymentReference?: string;
  studentId: string;
  semesterId: string;
  categorySlug: RoomCategorySlug;
  status: BookingStatus;
  preferences: {
    floorPreference?: FloorName | "any";
    notes?: string;
  };
  priceSnapshotPesewas: number;
  submittedAt: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionReason?: string;
}

export type AllocationStatus =
  | "held"
  | "confirmed"
  | "active"
  | "completed"
  | "released"
  | "cancelled";

export interface BedRecord {
  id: string;
  roomId: string;
  roomNumber: string;
  bedNumber: string;
  status: "available" | "maintenance" | "unavailable";
}

export interface RoomRecord {
  id: string;
  roomNumber: string;
  floor: FloorName;
  floorOrder: number;
  categorySlug: RoomCategorySlug;
  capacity: number;
  condition: "good" | "fair" | "needs_repair" | "out_of_service";
  status: "available" | "maintenance" | "unavailable";
}

export interface AllocationRecord {
  id: string;
  bookingId: string;
  studentId: string;
  bedId: string;
  roomId: string;
  roomNumber: string;
  bedNumber: string;
  semesterId: string;
  startsOn: string;
  endsOn: string;
  status: AllocationStatus;
  holdExpiresAt?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  checkinKeysIssued?: boolean;
  checkinNotes?: string;
  checkoutNotes?: string;
}

export interface InvoiceLine {
  id: string;
  invoiceId: string;
  kind: "accommodation" | "deposit" | "laundry" | "penalty" | "damage" | "adjustment";
  description: string;
  amountPesewas: number;
  createdBy: string;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  bookingId: string;
  studentId: string;
  semesterId: string;
  issuedAt: string;
  dueAt: string;
  lines: InvoiceLine[];
}

export type GatewayStatus =
  | "not_applicable"
  | "initiated"
  | "confirmed"
  | "failed"
  | "abandoned";

export type PaymentDecision = "pending" | "approved" | "rejected" | "closed";

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  studentId: string;
  amountPesewas: number;
  method: "momo" | "card" | "bank_transfer" | "cash";
  channel: "online" | "offline";
  gatewayStatus: GatewayStatus;
  gatewayReference?: string;
  decision: PaymentDecision;
  recordedBy: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
  proofReference?: string;
  idempotencyKey?: string;
  createdAt: string;
}

export interface ReceiptRecord {
  id: string;
  receiptNo: string;
  paymentId: string;
  publicCode: string;
  studentName: string;
  amountPesewas: number;
  issuedAt: string;
}

export interface RefundRecord {
  id: string;
  paymentId: string;
  invoiceId: string;
  amountPesewas: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  category: string;
  amountPesewas: number;
  incurredOn: string;
  description: string;
  recordedBy: string;
  approvedBy?: string;
  status: "pending" | "approved" | "rejected";
}

export type LaundryStatus = "requested" | "received" | "washing" | "ready" | "collected";

export interface LaundryRequestRecord {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  status: LaundryStatus;
  itemCount: number;
  verifiedCount?: number;
  tagNo?: string;
  notes?: string;
  requestedAt: string;
  updatedAt: string;
}

export interface MaintenanceRecord {
  id: string;
  roomNumber: string;
  reportedBy: string;
  reporterName: string;
  category: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  createdAt: string;
  resolvedAt?: string;
}

export type VisitPurpose = "Guest" | "Parent / Family" | "Delivery (Lobby)" | "Contractor";

export interface VisitorRecord {
  id: string;
  visitorName: string;
  visitorPhone?: string;
  visitPurpose: VisitPurpose;
  idType: string;
  idLast4: string;
  tagNumber?: string;
  tagReturned?: boolean;
  hostStudentId: string;
  hostStudentName: string;
  hostPhone?: string;
  hostConfirmed: boolean;
  passCode?: string;
  afterHoursReason?: string;
  roomNumber: string;
  timeIn: string;
  timeOut?: string;
  loggedBy: string;
}

export type VisitorPassStatus = "active" | "used" | "cancelled" | "expired";

export interface VisitorPassRecord {
  id: string;
  passCode: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  visitorName: string;
  visitorPhone: string;
  visitPurpose: VisitPurpose;
  expectedDate: string;
  status: VisitorPassStatus;
  createdAt: string;
  usedAt?: string;
}

export interface InspectionRecord {
  id: string;
  roomNumber: string;
  inspectorId: string;
  inspectorName?: string;
  score: number;
  notes: string;
  checklist?: Record<string, boolean>;
  inspectedAt: string;
  syncedFromOffline?: boolean;
}

export type IncidentSeverity = "low" | "medium" | "high" | "critical";
export type IncidentStatus = "open" | "escalated" | "resolved";

export interface IncidentRecord {
  id: string;
  category: "Security" | "Curfew / Visitor" | "Noise / Conduct" | "Safety / Health" | "Property Damage" | "Other";
  severity: IncidentSeverity;
  location: string;
  description: string;
  actionTaken: string;
  status: IncidentStatus;
  reportedBy: string;
  reporterName: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  documentType: "terms" | "privacy" | "house_rules" | "marketing_sms" | "guardian";
  version: string;
  accepted: boolean;
  acceptedAt: string;
}

export interface DataRequestRecord {
  id: string;
  userId: string;
  userName: string;
  requestType: "access" | "correction" | "deletion" | "objection";
  status: "open" | "in_review" | "completed" | "declined";
  dueAt: string;
  outcomeNote?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorRole: RoleName | "system";
  action: string;
  objectType: string;
  objectId: string;
  summary: string;
  createdAt: string;
}

export type DocumentKind =
  | "national_id"
  | "student_id"
  | "admission_letter"
  | "passport_photo";

export interface StudentDocumentRecord {
  id: string;
  studentId: string;
  type: DocumentKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: "clean" | "pending";
  verificationStatus: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  uploadedAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  audience: string;
  publishedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  readAt?: string;
  createdAt: string;
}

export interface NotificationPrefs {
  email: boolean;
  sms: boolean;
  inApp: boolean;
}

export interface ComplaintRecord {
  id: string;
  studentId: string;
  subject: string;
  description: string;
  status: "open" | "in_review" | "resolved";
  createdAt: string;
}

export type AllocationMode = "student_picks" | "manager_assigns";

export interface QuoteBankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  extraNote?: string;
}

export interface SystemSettings {
  hostelName: string;
  activeAcademicYear: string;
  activeSemesterId: string;
  activeSemesterName: string;
  semesterStartsOn: string;
  semesterEndsOn: string;
  bedHoldHours: number;
  minCheckinPercent: number;
  visitingHoursStart: string;
  visitingHoursEnd: string;
  allowMinorsWithGuardian: boolean;
  policyVersion: string;
  allocationMode: AllocationMode;
  defaultQuoteNote?: string;
  quoteBankDetails?: QuoteBankDetails;
  autoSendQuote?: boolean;
}
