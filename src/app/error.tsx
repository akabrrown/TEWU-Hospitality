"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[tewu-error-boundary]", { digest: error.digest, message: error.message });
  }, [error]);

  return (
    <main className="min-h-dvh bg-[#FAF6EF] px-4 py-16 flex items-center justify-center">
      <div className="w-full max-w-md rounded-[20px] border border-[#DFD6C5] bg-white p-7 text-center space-y-5 shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAEA] text-[#A32D2D]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold text-[#1B2321]">
            Something went wrong
          </h1>
          <p className="text-sm text-[#4B5955]">
            This page hit an unexpected error. Try reloading the view or return to the homepage.
          </p>
          {error.digest && (
            <p className="font-mono text-[11px] text-[#4B5955]/80">
              Ref: {error.digest}
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-full border border-[#DFD6C5] px-6 text-sm font-semibold text-[#1B2321] hover:border-[#0E4A46]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
