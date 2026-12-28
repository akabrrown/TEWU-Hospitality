export function formatGhs(pesewas: number): string {
  const negative = pesewas < 0;
  const abs = Math.abs(pesewas) / 100;
  const formatted = abs.toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${negative ? "-" : ""}GH₵ ${formatted}`;
}

export function formatAccraDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatAccraDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function hoursSince(iso: string): number {
  const diffMs = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diffMs / 3_600_000));
}

export function hoursRemaining(iso: string): number {
  const diffMs = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / 3_600_000));
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  errors?: Record<string, string[]>;
  request_id: string;
}

export function createProblem(
  status: number,
  code: string,
  title: string,
  detail: string,
  errors?: Record<string, string[]>
): ProblemDetail {
  return {
    type: `https://tewuhms.gh/errors/${code}`,
    title,
    status,
    code,
    detail,
    ...(errors ? { errors } : {}),
    request_id: crypto.randomUUID(),
  };
}
