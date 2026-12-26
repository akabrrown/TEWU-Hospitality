"use client";

import { useEffect, useState } from "react";
import { FileCheck2, Loader2, Lock, Upload } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError } from "@/components/ui/field-error";
import { formatAccraDateTime } from "@/lib/format";

interface StudentDoc {
  id: string;
  type: "national_id" | "student_id" | "admission_letter" | "passport_photo";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: string;
  verificationStatus: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  uploadedAt: string;
}

const DOC_LABELS: Record<StudentDoc["type"], string> = {
  national_id: "Ghana Card / National ID",
  student_id: "University Student ID",
  admission_letter: "Admission Letter",
  passport_photo: "Passport Photograph",
};

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export default function StudentDocumentsPage() {
  const [docs, setDocs] = useState<StudentDoc[]>([]);
  const [docType, setDocType] = useState<StudentDoc["type"]>("national_id");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/v1/student/documents");
    if (res.ok) {
      const json = await res.json();
      setDocs(json.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  function handleFileSelect(file: File | null) {
    setFileError(undefined);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_MIME.has(file.type)) {
      setFileError("Only PDF, JPG, PNG, or WebP files are accepted.");
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError("File must be 5 MB or smaller.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setFileError("Choose a PDF or image file to upload.");
      return;
    }
    setSubmitting(true);
    setFileError(undefined);
    const res = await fetch("/api/v1/student/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: docType,
        fileName: selectedFile.name,
        mimeType: selectedFile.type,
        sizeBytes: selectedFile.size,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFileError(json.detail ?? "Upload failed. Check file type and size.");
    } else {
      setSelectedFile(null);
      await load();
    }
    setSubmitting(false);
  }

  return (
    <AppShell role="student" userName="Resident">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            Private Verification Vault
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            Identity &amp; Admission Documents
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="docType" className="block text-sm font-medium mb-1.5">
                Document type
              </label>
              <select
                id="docType"
                value={docType}
                onChange={(e) => setDocType(e.target.value as StudentDoc["type"])}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              >
                {Object.entries(DOC_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="docFile" className="block text-sm font-medium mb-1.5">
                Select file (PDF, JPG, PNG · max 5 MB)
              </label>
              <input
                id="docFile"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 py-2 text-xs"
              />
              <FieldError id="docFile-err" message={fileError} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#4B5955] inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#0E4A46]" aria-hidden="true" />
              <span>Stored privately. Porters cannot view your ID documents.</span>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              <span>Upload for Verification</span>
            </button>
          </div>
        </form>

        <section className="space-y-3">
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Uploaded Documents
          </h2>
          {loading ? (
            <div className="h-24 animate-pulse rounded-[14px] bg-[#F2ECE0]" />
          ) : docs.length === 0 ? (
            <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-8 text-center space-y-2">
              <FileCheck2 className="mx-auto h-8 w-8 text-[#0E4A46]/50" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">No documents uploaded yet</p>
              <p className="text-xs text-[#4B5955]">
                Upload your Ghana Card and Admission Letter to speed up check-in approval.
              </p>
            </div>
          ) : (
            docs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-heading text-sm font-bold text-[#1B2321]">
                    {DOC_LABELS[doc.type]}
                  </p>
                  <p className="text-xs text-[#4B5955]">
                    {doc.fileName} · {(doc.sizeBytes / 1024).toFixed(0)} KB ·{" "}
                    {formatAccraDateTime(doc.uploadedAt)}
                  </p>
                  {doc.rejectionReason && (
                    <p className="mt-1 text-xs text-[#8B2323]">
                      Reason: {doc.rejectionReason}
                    </p>
                  )}
                </div>
                <StatusChip
                  label={doc.verificationStatus}
                  tone={
                    doc.verificationStatus === "verified"
                      ? "moss"
                      : doc.verificationStatus === "rejected"
                        ? "brick"
                        : "amber"
                  }
                  icon={
                    doc.verificationStatus === "verified"
                      ? "check"
                      : doc.verificationStatus === "rejected"
                        ? "x"
                        : "clock"
                  }
                />
              </article>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
}
