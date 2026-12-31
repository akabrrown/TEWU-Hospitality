import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const GH_PHONE = /^0\d{9}$|^\+233\d{9}$/;

export const REGISTRATION_INSTITUTION_IDS = [
  "inst-ug",
  "inst-upsa",
  "inst-gimpa",
  "inst-gctu",
  "inst-knust-acc",
  "inst-other",
] as const;

const INSTITUTION_OTHER_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9.,()'& -]+$/;

export const registerStudentSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full legal name")
    .max(80, "Name is too long")
    .regex(/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/, "Name can only contain letters, spaces, hyphens, or apostrophes"),
  gender: z.enum(["male", "female"], {
    errorMap: () => ({ message: "Select male or female for same-gender room placement" }),
  }),
  email: z.string().trim().email("Enter a valid email address").max(120, "Email is too long"),
  phone: z
    .string()
    .trim()
    .regex(GH_PHONE, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
  institutionId: z.enum(REGISTRATION_INSTITUTION_IDS, {
    errorMap: () => ({ message: "Select your university or choose Other" }),
  }),
  institutionOther: z
    .string()
    .trim()
    .max(120, "University name is too long")
    .optional(),
  programme: z
    .string()
    .trim()
    .min(2, "Enter your programme of study")
    .max(120, "Programme name is too long"),
  level: z.enum(["Level 100", "Level 200", "Level 300", "Level 400", "Postgraduate"], {
    errorMap: () => ({ message: "Select your academic level" }),
  }),
  studentNumber: z
    .string()
    .trim()
    .min(3, "Enter your student ID number")
    .max(30, "Student ID is too long")
    .regex(/^[A-Za-z0-9\/-]+$/, "Student ID can only contain letters, numbers, / or -"),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth")
    .refine((v) => {
      const d = new Date(`${v}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return false;
      const now = new Date();
      const age = (now.getTime() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return age >= 15 && age <= 80;
    }, "Enter a valid date of birth (student must be 15+ years old)"),
  emergencyContactName: z
    .string()
    .trim()
    .min(2, "Enter emergency contact name")
    .max(80, "Name is too long"),
  emergencyContactPhone: z
    .string()
    .trim()
    .regex(GH_PHONE, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  guardianName: z.string().trim().max(80, "Name is too long").optional(),
  guardianPhone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || GH_PHONE.test(v), "Enter a valid 10-digit Ghana phone number"),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Accommodation Terms" }),
  }),
  acceptPrivacy: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Privacy Notice" }),
  }),
}).superRefine((data, ctx) => {
  if (data.institutionId === "inst-other") {
    const custom = (data.institutionOther ?? "").trim();
    if (custom.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["institutionOther"],
        message: "Enter your university or institution name",
      });
    } else if (!INSTITUTION_OTHER_RE.test(custom)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["institutionOther"],
        message: "Use letters, numbers, spaces, and basic punctuation only",
      });
    }
  }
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

export const updateBookingPeriodSchema = z.object({
  activeAcademicYear: z.string().trim().min(4, "Enter academic year (e.g. 2027/2028)").max(30),
  activeSemesterName: z.string().trim().min(4, "Enter booking period label (e.g. 2027/2028 · Sem 2 Open for Booking)").max(80),
});

export const createQuoteRequestSchema = z.object({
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
  notes: z.string().trim().max(400).optional(),
  acceptHouseRules: z.literal(true, {
    errorMap: () => ({ message: "Accept the House Rules before submitting" }),
  }),
});

export const sendQuoteSchema = z.object({
  quotedAmountGhs: z.number().positive("Quote amount must be greater than GH₵ 0").max(200000, "Amount exceeds limit"),
  quoteNote: z.string().trim().max(600, "Bank details note cannot exceed 600 characters").optional(),
});

export const updateDefaultQuoteNoteSchema = z.object({
  defaultQuoteNote: z
    .string()
    .trim()
    .min(10, "Enter at least 10 characters with your bank payment instructions")
    .max(600, "Default bank details note cannot exceed 600 characters"),
});

export const quoteBankDetailsSchema = z.object({
  bankName: z.string().trim().max(100, "Bank name is too long"),
  accountName: z.string().trim().max(120, "Account name is too long"),
  accountNumber: z.string().trim().max(40, "Account number is too long"),
  branch: z.string().trim().max(80, "Branch name is too long"),
  extraNote: z.string().trim().max(240, "Extra note cannot exceed 240 characters").optional(),
});

export const updateQuoteSettingsSchema = z
  .object({
    autoSendQuote: z.boolean(),
    bankDetails: quoteBankDetailsSchema,
  })
  .superRefine((v, ctx) => {
    if (v.autoSendQuote) {
      if (v.bankDetails.bankName.length < 2) {
        ctx.addIssue({ code: "custom", path: ["bankDetails", "bankName"], message: "Enter your bank name before enabling auto-quote" });
      }
      if (v.bankDetails.accountName.length < 2) {
        ctx.addIssue({ code: "custom", path: ["bankDetails", "accountName"], message: "Enter the account name before enabling auto-quote" });
      }
      if (v.bankDetails.accountNumber.length < 5) {
        ctx.addIssue({ code: "custom", path: ["bankDetails", "accountNumber"], message: "Enter a valid account number before enabling auto-quote" });
      }
      if (v.bankDetails.branch.length < 2) {
        ctx.addIssue({ code: "custom", path: ["bankDetails", "branch"], message: "Enter the bank branch before enabling auto-quote" });
      }
    }
  });

export const markQuotePaidSchema = z.object({
  paymentReference: z.string().trim().min(3, "Enter the bank transfer reference or teller slip #").max(120),
  amountGhs: z.number().positive("Paid amount must be greater than GH₵ 0").max(200000).optional(),
});

export const rejectQuoteSchema = z.object({
  reason: z.string().trim().min(3, "Provide a clear reason when rejecting").max(400),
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

export const verifyDocumentSchema = z
  .object({
    documentId: z.string().min(1, "Document ID is required"),
    decision: z.enum(["verified", "rejected"]),
    reason: z.string().trim().optional(),
  })
  .refine((v) => v.decision === "verified" || (v.reason && v.reason.length >= 3), {
    message: "Provide a clear rejection reason (min 3 characters)",
    path: ["reason"],
  });

export const updateMaintenanceStatusSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
});

export const updateComplaintStatusSchema = z.object({
  complaintId: z.string().min(1),
  status: z.enum(["open", "in_review", "resolved"]),
});

export const recordExpenseSchema = z.object({
  category: z.enum([
    "Utilities (ECG & Water)",
    "Maintenance Supplies",
    "Generator & Fuel",
    "Cleaning & Sanitation",
    "Security & Operations",
    "Internet & Telecoms",
    "Other",
  ]),
  amountGhs: z.number().positive("Amount must be greater than GH₵ 0"),
  incurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select the expense date"),
  description: z.string().trim().min(5, "Describe the expense clearly").max(300),
});

export const requestRefundSchema = z.object({
  paymentId: z.string().min(1, "Select an approved payment"),
  amountGhs: z.number().positive("Refund amount must be greater than GH₵ 0"),
  reason: z.string().trim().min(6, "Provide a clear refund justification").max(400),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(4, "Enter a clear title (min 4 characters)").max(120),
  body: z.string().trim().min(10, "Write the announcement message (min 10 characters)").max(1000),
  audience: z.enum(["All Residents", "Ground – 2nd Floor", "3rd – 5th Floor", "New Applicants"]),
});

export const ownerDecideExpenseSchema = z.object({
  expenseId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export const ownerDecideRefundSchema = z.object({
  refundId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export const updateCategoryRateSchema = z.object({
  categorySlug: z.enum([
    "2-in-1-standard",
    "1-in-1-standard",
    "2-in-1-standard-kitchen",
    "1-in-1-standard-kitchen",
    "2-in-1-big-kitchen",
  ]),
  priceGhs: z.number().min(1000, "Rate must be at least GH₵ 1,000").max(100000, "Rate exceeds maximum limit"),
});

export const createStaffUserSchema = z.object({
  name: z.string().trim().min(2, "Enter staff full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number"),
  role: z.enum(["porter", "manager", "owner", "laundry_staff", "super_admin"]),
  password: z.string().min(8, "Temporary password must be at least 8 characters"),
});

export const updateUserAccountSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["active", "suspended"]).optional(),
  role: z.enum(["student", "porter", "manager", "owner", "laundry_staff", "super_admin"]).optional(),
});

export const updateSystemSettingsSchema = z.object({
  activeAcademicYear: z.string().trim().min(4, "Enter academic year (e.g. 2026/2027)"),
  activeSemesterName: z.string().trim().min(4, "Enter semester name"),
  bedHoldHours: z.number().int().min(1, "Must be 1–168 hours").max(168, "Must be 1–168 hours"),
  minCheckinPercent: z.number().int().min(10, "Must be 10–100%").max(100, "Must be 10–100%"),
  visitingHoursStart: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  visitingHoursEnd: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  allowMinorsWithGuardian: z.boolean(),
  policyVersion: z.string().trim().min(2, "Enter policy version (e.g. v1.1)"),
});

export const decideDataRequestSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(["in_review", "completed", "declined"]),
  outcomeNote: z.string().trim().min(4, "Provide an outcome note for the Act 843 compliance record").max(400),
});

export const walkInLaundrySchema = z.object({
  studentId: z.string().min(1, "Select the resident"),
  itemCount: z.number().int().min(1, "Enter at least 1 garment").max(60, "Max 60 garments per batch"),
  tagNo: z.string().trim().min(3, "Enter physical bag tag #").max(20),
  notes: z.string().trim().max(250).optional(),
});

export const addLaundryChargeSchema = z.object({
  studentId: z.string().min(1, "Select the resident"),
  service: z.enum([
    "Duvet / Comforter Wash",
    "Express Same-Day Wash",
    "Ironing Bundle",
    "Stain Treatment",
    "Extra Load",
  ]),
  amountGhs: z.number().min(5, "Minimum charge is GH₵ 5").max(500, "Maximum single add-on is GH₵ 500"),
  note: z.string().trim().max(180).optional(),
});

export const updateStaffProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$|^\+233\d{9}$/, "Enter a valid 10-digit Ghana phone number (e.g. 0241234567)"),
  mfaEnabled: z.boolean().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "New password must differ from your current password",
    path: ["newPassword"],
  });
