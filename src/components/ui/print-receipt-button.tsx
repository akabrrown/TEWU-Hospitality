"use client";

import { Printer } from "lucide-react";

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex min-h-[42px] items-center gap-2 rounded-[8px] bg-[#0E4A46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>Print / Save PDF</span>
    </button>
  );
}
