import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  XCircle,
} from "lucide-react";

export type ChipTone = "moss" | "amber" | "brick" | "teal" | "neutral";

const TONE_STYLES: Record<ChipTone, string> = {
  moss: "bg-[#E6F3EB] text-[#1E5936] border-[#B9DFC8]",
  amber: "bg-[#FBF1DF] text-[#7A4B07] border-[#EBD2A4]",
  brick: "bg-[#FBEAEA] text-[#8B2323] border-[#E8BDBD]",
  teal: "bg-[#E4F0EF] text-[#0E4A46] border-[#B6D4D1]",
  neutral: "bg-[#F2ECE0] text-[#3B4743] border-[#DFD6C5]",
};

export function StatusChip({
  label,
  tone = "neutral",
  icon = "clock",
}: {
  label: string;
  tone?: ChipTone;
  icon?: "check" | "clock" | "x" | "alert" | "bed" | "lock" | "shield";
}) {
  const Icon =
    icon === "check"
      ? CheckCircle2
      : icon === "x"
        ? XCircle
        : icon === "alert"
          ? AlertCircle
          : icon === "bed"
            ? BedDouble
            : icon === "lock"
              ? Lock
              : icon === "shield"
                ? ShieldAlert
                : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_STYLES[tone]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
