import { formatGhs } from "@/lib/format";

export const TEWU_DESK_WHATSAPP = "233275599559";

export function formatGhanaWhatsAppPhone(raw: string): string | null {
  const digits = raw.replace(/\D+/g, "");
  if (digits.startsWith("233") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `233${digits.slice(1)}`;
  if (digits.length === 9) return `233${digits}`;
  return null;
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
        ? `Official Fee: ${formatGhs(input.quotedAmountPesewas)}`
        : "Official Fee: Check your portal";
    return [
      `Hello ${firstName},`,
      `Your TEWU Hospitality room quote (${input.quoteNo}) is ready.`,
      "",
      `Room Category: ${input.categoryName}`,
      feeLine,
      input.quoteNote ? `Payment Details: ${input.quoteNote}` : "Payment Details: Check your student portal.",
      "",
      `After payment, submit your bank reference and proof here: ${portalUrl}`,
    ].join("\n");
  }

  if (input.status === "paid_confirmed") {
    return [
      `Hello ${firstName},`,
      `We have confirmed your bank payment for Quote ${input.quoteNo}.`,
      input.paymentReference ? `Bank Reference: ${input.paymentReference}` : null,
      "",
      "Management is assigning your room and bed now. Check your live status here:",
      portalUrl,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  if (input.status === "allocated") {
    return [
      `Hello ${firstName},`,
      `Congratulations! Your TEWU Hospitality room has been assigned (${input.quoteNo}).`,
      "",
      `Room: ${input.roomNumber ?? "Assigned"}`,
      input.bedNumber ? `Bed: ${input.bedNumber}` : null,
      input.floor ? `Floor: ${input.floor}` : null,
      "",
      `View your room details here: https://tewuhospitality.vercel.app/student/room`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  return [
    `Hello ${firstName},`,
    `There is an update on your TEWU Hospitality quote request (${input.quoteNo}).`,
    input.reason ? `Reason: ${input.reason}` : null,
    "",
    `You can review or submit a new request here: ${portalUrl}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const normalized = formatGhanaWhatsAppPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
