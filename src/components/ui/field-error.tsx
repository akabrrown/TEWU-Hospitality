import { AlertCircle } from "lucide-react";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#A32D2D]"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

export function fieldInputClass(hasError: boolean, extra = ""): string {
  return `w-full min-h-[48px] rounded-[10px] border bg-white px-4 text-[#1B2321] placeholder:text-[#4B5955]/60 transition-colors ${
    hasError
      ? "border-[#A32D2D] bg-[#FBEAEA]/30 focus:border-[#A32D2D]"
      : "border-[#DFD6C5] focus:border-[#0E4A46]"
  } ${extra}`;
}
