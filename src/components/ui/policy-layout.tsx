import Link from "next/link";
import { Building2 } from "lucide-react";
import { SiteFooter } from "./footer";

export function PolicyLayout({
  title,
  version = "Draft v1.0",
  children,
}: {
  title: string;
  version?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <header className="border-b border-[#DFD6C5] bg-[#FAF6EF]">
        <div className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#0E4A46] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality
            </span>
          </Link>
          <Link href="/login" className="text-sm font-medium text-[#0E4A46] hover:underline">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 py-10 sm:px-6">
        <article className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#F2ECE0] pb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B34E28]">
              {version}
            </span>
            <h1 className="mt-1 font-heading text-2xl font-bold text-[#0E4A46]">
              {title}
            </h1>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[#1B2321]">
            {children}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
