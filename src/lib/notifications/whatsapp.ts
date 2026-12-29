import { formatAccraDateTime, formatGhs } from "@/lib/format";

export const TEWU_DESK_WHATSAPP = "233275599559";
export const TEWU_DESK_PHONE_DISPLAY = "+233 27 559 9559";
const DIVIDER = "━━━━━━━━━━━━━━━━━━";

function titleCaseFirst(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function formatGhanaWhatsAppPhone(raw: string): string | null {
  const digits = raw.replace(/\D+/g, "");
  if (digits.startsWith("233") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `233${digits.slice(1)}`;
  if (digits.length === 9) return `233${digits}`;
  return null;
}

export function buildDeskQuoteRequestWhatsAppMessage(input: {
  quoteNo: string;
  semesterName: string;
  status: string;
  submittedAt: string;
  categoryName: string;
  floorPreference: string;
  priceSnapshotPesewas: number;
  quotedAmountPesewas?: number;
  notes?: string;
  studentInfo?: {
    fullName?: string;
    studentNumber?: string;
    institutionName?: string;
    programme?: string;
    level?: string;
    gender?: string;
    email?: string;
    phone?: string;
  };
}): string {
  const amount = input.quotedAmountPesewas ?? input.priceSnapshotPesewas;
  const amountLabel = input.quotedAmountPesewas
    ? "Official Quoted Fee"
    : "Guide Semester Rate";
  const statusLabel = titleCaseFirst(input.status.replace(/_/g, " "));
  const isNewRequest = input.status === "quote_requested" || input.status === "submitted";
  const subtitle = isNewRequest ? "_New Room Quote Request_" : "_Quote Request Follow-Up_";

  const studentLines = [
    input.studentInfo?.fullName ? `• Name: ${input.studentInfo.fullName}` : null,
    input.studentInfo?.gender ? `• Gender: ${titleCaseFirst(input.studentInfo.gender)}` : null,
    input.studentInfo?.institutionName
      ? `• Institution: ${input.studentInfo.institutionName}`
      : null,
    input.studentInfo?.studentNumber ? `• Student ID: ${input.studentInfo.studentNumber}` : null,
    input.studentInfo?.programme
      ? `• Programme: ${input.studentInfo.programme}${input.studentInfo.level ? ` (${input.studentInfo.level})` : ""}`
      : null,
    input.studentInfo?.phone ? `• Phone: ${input.studentInfo.phone}` : null,
    input.studentInfo?.email ? `• Email: ${input.studentInfo.email}` : null,
  ].filter((line): line is string => line !== null);

  const roomLines = [
    `• Category: ${input.categoryName}`,
    `• Floor Pref: ${input.floorPreference}`,
    `• ${amountLabel}: ${amount > 0 ? formatGhs(amount) : "Pending quote"}`,
    input.notes?.trim() ? `• Note: ${input.notes.trim()}` : null,
  ].filter((line): line is string => line !== null);

  const closing = isNewRequest
    ? "Please share the official quote and bank payment details when ready.\nThank you! 🙏"
    : "Kindly check my quote request and advise on the next step.\nThank you! 🙏";

  return [
    "🏨 *TEWU HOSPITALITY*",
    subtitle,
    DIVIDER,
    "",
    `📌 *Reference:* \`${input.quoteNo}\``,
    `📅 *Period:* ${input.semesterName}`,
    `⏳ *Status:* ${statusLabel}`,
    `🕒 *Submitted:* ${formatAccraDateTime(input.submittedAt)}`,
    ...(studentLines.length > 0 ? ["", "👤 *STUDENT DETAILS*", ...studentLines] : []),
    "",
    "🏠 *ROOM REQUEST*",
    ...roomLines,
    "",
    DIVIDER,
    closing,
  ].join("\n");
}

export function buildStudentWhatsAppUpdateMessage(input: {
  studentName: string;
  quoteNo: string;
  categoryName: string;
  status: "quoted" | "paid_confirmed" | "allocated" | "rejected";
  quotedAmountPesewas?: number;
  quoteNote?: string;
  paymentReference?: string;
  roomNumber?: string;
  bedNumber?: string;
  floor?: string;
  reason?: string;
  portalUrl?: string;
}): string {
  const portalUrl = input.portalUrl || "https://tewuhospitality.vercel.app/student/apply";
  const firstName = input.studentName.trim().split(/\s+/)[0] || "there";

  if (input.status === "quoted") {
    const feeLine =
      input.quotedAmountPesewas && input.quotedAmountPesewas > 0
        ? `• Official Fee: ${formatGhs(input.quotedAmountPesewas)}`
        : "• Official Fee: Check your student portal";
    return [
      "🏨 *TEWU HOSPITALITY*",
      "_Official Room Quote Ready_",
      DIVIDER,
      "",
      `Hello ${firstName}, 👋`,
      `Your room quote request *\`${input.quoteNo}\`* has been reviewed and your official quote is ready.`,
      "",
      "🧾 *QUOTE SUMMARY*",
      `• Room Category: ${input.categoryName}`,
      feeLine,
      input.quoteNote
        ? `• Payment Details: ${input.quoteNote}`
        : "• Payment Details: Check your student portal",
      "",
      "📝 *NEXT STEP*",
      "After completing your bank transfer or branch deposit, submit your bank reference and proof of payment here:",
      `🔗 ${portalUrl}`,
      "",
      DIVIDER,
      `Questions? Reply directly to this chat or call *${TEWU_DESK_PHONE_DISPLAY}*.`,
    ].join("\n");
  }

  if (input.status === "paid_confirmed") {
    return [
      "🏨 *TEWU HOSPITALITY*",
      "_Bank Payment Confirmed_",
      DIVIDER,
      "",
      `Hello ${firstName}, 👋`,
      `We have verified your bank payment for quote *\`${input.quoteNo}\`*. Thank you! ✅`,
      "",
      "💳 *PAYMENT DETAILS*",
      `• Room Category: ${input.categoryName}`,
      input.paymentReference ? `• Bank Reference: ${input.paymentReference}` : null,
      "",
      "⏳ *WHAT HAPPENS NEXT*",
      "Management is now assigning your room and bed. We will update you as soon as your allocation is complete.",
      "",
      `🔗 Track live status: ${portalUrl}`,
      "",
      DIVIDER,
      `Client Service Desk · *${TEWU_DESK_PHONE_DISPLAY}*`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  if (input.status === "allocated") {
    return [
      "🏨 *TEWU HOSPITALITY*",
      "_Room & Bed Assigned_",
      DIVIDER,
      "",
      `Congratulations, ${firstName}! 🎉`,
      `Your room allocation for quote *\`${input.quoteNo}\`* is complete. Welcome home! 🔑`,
      "",
      "🛏️ *YOUR ROOM DETAILS*",
      `• Category: ${input.categoryName}`,
      `• Room: ${input.roomNumber ?? "Assigned"}`,
      input.bedNumber ? `• Bed: ${input.bedNumber}` : null,
      input.floor ? `• Floor: ${input.floor}` : null,
      "",
      "🔗 View your room details & check-in info:",
      "https://tewuhospitality.vercel.app/student/room",
      "",
      DIVIDER,
      `Client Service Desk · *${TEWU_DESK_PHONE_DISPLAY}*`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  return [
    "🏨 *TEWU HOSPITALITY*",
    "_Quote Request Update_",
    DIVIDER,
    "",
    `Hello ${firstName},`,
    `There is an update regarding your quote request *\`${input.quoteNo}\`* (${input.categoryName}).`,
    input.reason ? "" : null,
    input.reason ? `⚠️ *Reason:* ${input.reason}` : null,
    "",
    "🔗 Review or submit a new request:",
    portalUrl,
    "",
    DIVIDER,
    `Need help choosing another room? Reply here or call *${TEWU_DESK_PHONE_DISPLAY}*.`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export interface QuoteBankDetailsInput {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  extraNote?: string;
}

export function formatHumanizedQuoteMessage(
  details: QuoteBankDetailsInput,
  quoteNo?: string
): string {
  const bank = details.bankName.trim();
  const acctName = details.accountName.trim();
  const acctNum = details.accountNumber.trim();
  const branch = details.branch.trim();
  const extra = details.extraNote?.trim();
  const refLabel = quoteNo?.trim() ? `Quote # (${quoteNo.trim()})` : "your Quote #";

  return [
    "Thank you for choosing TEWU Hospitality. Please pay your quoted semester fee via bank transfer or branch deposit using the account details below:",
    "",
    `Bank: ${bank}`,
    `Account Name: ${acctName}`,
    `Account Number: ${acctNum}`,
    `Branch: ${branch}`,
    "",
    `Please use ${refLabel} as your payment reference, then upload your payment proof on your student portal for manual verification.`,
    "",
    "Once management confirms your payment, your room and bed will be assigned manually and posted to your portal.",
    ...(extra ? ["", extra] : []),
  ].join("\n");
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const normalized = formatGhanaWhatsAppPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
