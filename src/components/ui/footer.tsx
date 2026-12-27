import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DFD6C5] bg-[#F2ECE0]/70 text-sm text-[#4B5955]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-heading text-base font-bold text-[#0E4A46]">
              Tewu Hospitality
            </p>
            <p className="text-xs text-[#4B5955]">
              Student Residence ·{" "}
              <a
                href="https://maps.app.goo.gl/8b1irWJBDijt8i5H6"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#0E4A46]"
              >
                Kinshasha Avenue, Accra (View Map)
              </a>
            </p>
          </div>
          <nav
            aria-label="Legal and policies"
            className="grid grid-cols-2 gap-x-4 gap-y-1 sm:flex sm:flex-wrap sm:gap-x-5 sm:gap-y-2 text-xs w-full sm:w-auto"
          >
            <Link href="/how-to-apply" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline font-semibold text-[#0E4A46]">
              How to apply
            </Link>
            <Link href="/terms" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Accommodation Terms
            </Link>
            <Link href="/privacy" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Privacy Notice
            </Link>
            <Link href="/house-rules" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              House Rules
            </Link>
            <Link href="/refund-policy" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Refund Policy
            </Link>
            <Link href="/cookies" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Cookies
            </Link>
            <Link href="/accessibility" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Accessibility
            </Link>
            <Link href="/receipts/verify/TEWU-VRF-8841A" className="min-h-[34px] inline-flex items-center hover:text-[#0E4A46] hover:underline">
              Verify Receipt
            </Link>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFD6C5] pt-4 text-xs text-[#4B5955]">
          <p>© {new Date().getFullYear()} Tewu Hospitality. All rights reserved.</p>
          <p className="text-[#4B5955]">Powered by Codey Dev</p>
        </div>
      </div>
    </footer>
  );
}
