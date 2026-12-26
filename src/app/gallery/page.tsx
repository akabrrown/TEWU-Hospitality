import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialHeader } from "@/components/home/editorial-header";
import { PhotoGallery } from "@/components/gallery/photo-gallery";
import { SiteFooter } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Tour the rooms, private kitchenettes, study spaces, and residence exterior at Tewu Hospitality on Kinshasha Avenue, Accra.",
};

export default function GalleryPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />

      <main className="flex-1 pt-24 sm:pt-32">
        <section className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-6 lg:px-8 space-y-7 sm:space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
                Visual Tour · Kinshasha Avenue
              </p>
              <h1 className="mt-2 font-heading text-[clamp(1.875rem,6.5vw,3rem)] font-extrabold text-[#1B2321] leading-[1.08]">
                Residence Gallery
              </h1>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#B34E28] px-6 text-sm font-semibold text-white hover:bg-[#963F1E]"
            >
              <span>Reserve a bed</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <PhotoGallery />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
