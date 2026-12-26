import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerStudentSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full legal name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  institutionId: z.string().min(1, "Select your institution"),
  programme: z.string().trim().min(2, "Enter your programme of study"),
  level: z.string().min(1, "Select your academic level"),
  studentNumber: z.string().trim().min(3, "Enter your student ID number"),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth"),
  emergencyContactName: z.string().trim().min(2, "Enter emergency contact name"),
  emergencyContactPhone: z.string().trim().min(10, "Enter emergency contact phone"),
  guardianName: z.string().trim().optional(),
  guardianPhone: z.string().trim().optional(),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Accommodation Terms" }),
  }),
  acceptPrivacy: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Privacy Notice" }),
  }),
});

export const createBookingSchema = z.object({
  categorySlug: z.enum([
    "2-in-1-standard",
    "1-in-1-standard",
    "2-in-1-standard-kitchen",
    "1-in-1-standard-kitchen",
    "2-in-1-big-kitchen",
  ]),
  floorPreference: z
    .enum(["any", "Ground Floor", "1st Floor", "2nd Floor", "3rd Floor", "4th Floor", "5th Floor"])
    .default("any"),
  bedId: z.string().trim().optional(),
  notes: z.string().max(400).optional(),
  acceptHouseRules: z.literal(true, {
    errorMap: () => ({ message: "Accept the House Rules before submitting" }),
  }),
});

export const updateAllocationModeSchema = z.object({
  allocationMode: z.enum(["student_picks", "manager_assigns"]),
});

export const reviewBookingSchema = z
  .object({
    action: z.enum(["approve", "reject", "needs_info"]),
    reason: z.string().trim().optional(),
    bedId: z.string().optional(),
  })
  .refine(
    (v) => v.action === "approve" || (v.reason && v.reason.length >= 3),
    { message: "Provide a clear reason when rejecting or requesting info", path: ["reason"] }
  );

export const allocateBedSchema = z.object({
  bookingId: z.string().min(1),
  bedId: z.string().min(1),
});

export const createPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amountPesewas: z.number().int().positive("Amount must be greater than zero"),
  method: z.enum(["momo", "card", "bank_transfer", "cash"]),
  channel: z.enum(["online", "offline"]),
  proofReference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().min(6),
});

export const decidePaymentSchema = z
  .object({
    decision: z.enum(["approved", "rejected"]),
    note: z.string().trim().optional(),
  })
  .refine(
    (v) => v.decision === "approved" || (v.note && v.note.length >= 3),
    { message: "A rejection reason is required", path: ["note"] }
  );

export const createLaundrySchema = z.object({
  itemCount: z.number().int().min(1).max(60),
  notes: z.string().trim().max(250).optional(),
});

export const updateLaundryStatusSchema = z.object({
  status: z.enum(["received", "washing", "ready", "collected"]),
  verifiedCount: z.number().int().min(1).max(60).optional(),
  tagNo: z.string().trim().max(32).optional(),
});

export const createMaintenanceSchema = z.object({
  roomNumber: z.string().min(1),
  category: z.enum(["Plumbing", "Electrical", "Furniture", "Air Conditioning", "Security", "Other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  description: z.string().trim().min(5, "Describe the issue clearly"),
});

export const createVisitorSchema = z.object({
  visitorName: z.string().trim().min(2, "Enter visitor's full name"),
  visitorPhone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  visitPurpose: z.enum(["Guest", "Parent / Family", "Delivery (Lobby)", "Contractor"]),
  idType: z.enum(["Ghana Card", "Student ID", "Passport", "Voter ID"]),
  idLast4: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4}$/, "Enter exactly the last 4 alphanumeric ID characters"),
  tagNumber: z.string().trim().max(12, "Tag number is too long").optional(),
  hostStudentId: z.string().min(1, "Select the host resident"),
  hostConfirmed: z.literal(true, {
    errorMap: () => ({ message: "Confirm host resident approval or verify a Visitor Pass first" }),
  }),
  passCode: z.string().trim().max(12).optional(),
  afterHoursReason: z.string().trim().max(240).optional(),
});

export const createVisitorPassSchema = z.object({
  visitorName: z.string().trim().min(2, "Enter visitor's full name"),
  visitorPhone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number"),
  visitPurpose: z.enum(["Guest", "Parent / Family", "Delivery (Lobby)", "Contractor"]),
  expectedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the expected visit date"),
});

export const checkOutVisitorSchema = z.object({
  visitorId: z.string().min(1, "Visitor ID is required"),
  tagReturned: z.boolean().optional(),
});

export const createInspectionSchema = z.object({
  roomNumber: z.string().trim().min(1, "Select a room number"),
  score: z.number().int().min(0, "Score must be 0–100").max(100, "Score must be 0–100"),
  notes: z.string().trim().min(3, "Add brief inspection findings").max(500),
  checklist: z.record(z.boolean()).optional(),
  syncedFromOffline: z.boolean().optional(),
});

export const createIncidentSchema = z.object({
  category: z.enum([
    "Security",
    "Curfew / Visitor",
    "Noise / Conduct",
    "Safety / Health",
    "Property Damage",
    "Other",
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  location: z.string().trim().min(2, "Enter room number or floor/area"),
  description: z.string().trim().min(8, "Describe what happened (at least 8 characters)").max(600),
  actionTaken: z.string().trim().min(4, "Record the immediate action taken").max(400),
});

export const updateIncidentStatusSchema = z.object({
  incidentId: z.string().min(1),
  status: z.enum(["open", "escalated", "resolved"]),
});

export const createDataRequestSchema = z.object({
  requestType: z.enum(["access", "correction", "deletion", "objection"]),
  note: z.string().trim().max(400).optional(),
});

export const contactInquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  topic: z.enum(["Book a Residence Tour", "Room Availability", "Payments & Billing", "General Inquiry"]),
  message: z.string().trim().min(10, "Write at least 10 characters so our desk can help you"),
});

export const uploadDocumentSchema = z.object({
  type: z.enum(["national_id", "student_id", "admission_letter", "passport_photo"]),
  fileName: z.string().trim().min(3, "Select a file to upload").max(140),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"], {
    errorMap: () => ({ message: "Only PDF, JPG, PNG, or WebP files are accepted" }),
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("File cannot be empty")
    .max(5 * 1024 * 1024, "File must be 5 MB or smaller"),
});

export const updateProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number"),
  emergencyContactName: z.string().trim().min(2, "Enter emergency contact name"),
  emergencyContactPhone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number"),
  nextOfKin: z.string().trim().min(2, "Enter next of kin full name"),
});

export const createComplaintSchema = z.object({
  subject: z.string().trim().min(4, "Enter a short subject (min 4 characters)").max(120),
  description: z.string().trim().min(10, "Describe your concern clearly (min 10 characters)").max(1000),
});
