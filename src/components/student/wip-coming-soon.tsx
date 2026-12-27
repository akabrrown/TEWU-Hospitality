import Link from "next/link";
import { ArrowLeft, Clock, Phone } from "lucide-react";

export function WipComingSoon({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-8 space-y-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF1DC] px-3 py-1 text-xs font-semibold text-[#8F5B0C]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Coming Soon</span>
        </span>
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">{title}</h1>
          <p className="text-sm text-[#4B5955] leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/student"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Overview</span>
          </Link>
          <a
            href="tel:+233275599559"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#DFD6C5] bg-white px-5 text-sm font-semibold text-[#1B2321] hover:border-[#0E4A46]"
          >
            <Phone className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
            <span>+233 27 559 9559</span>
          </a>
        </div>
      </div>
    </div>
  );
}
