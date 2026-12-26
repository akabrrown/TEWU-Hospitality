"use client";

import { Download } from "lucide-react";

export function CsvExportButton({
  filename,
  headers,
  rows,
}: {
  filename: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  function handleExport() {
    const escapeCell = (val: string | number) => {
      const s = String(val);
      return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      className="w-full sm:w-auto inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Export CSV Ledger</span>
    </button>
  );
}
