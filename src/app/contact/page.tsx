import type { Metadata } from "next";
import { Clock, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { EditorialHeader } from "@/components/home/editorial-header";
import { ContactForm } from "@/components/contact/contact-form";
import { SiteFooter } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Tewu Hospitality on Kinshasha Avenue, Accra — book a residence tour, ask about room availability, or get directions.",
};

export default function ContactPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6EF] text-[#1B2321]">
      <EditorialHeader />

      <main className="flex-1 pt-24 sm:pt-32">
        <section className="mx-auto max-w-[1240px] px-4 pb-16 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Contact &amp; Tours
            </p>
            <h1 className="font-heading text-[clamp(1.875rem,6.5vw,3rem)] font-extrabold text-[#1B2321] leading-[1.08]">
              Visit us on Kinshasha Avenue.
            </h1>
            <p className="text-[15px] sm:text-base text-[#4B5955]">
              Questions about rooms, Mobile Money billing, or scheduling a walk-through? Reach our desk directly.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7">
              <ContactForm />
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4">
                <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
                  Front Desk Details
                </h2>
                <ul className="space-y-3.5 text-sm text-[#1B2321]">
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-[#B34E28] shrink-0" aria-hidden="true" />
                    <span>Kinshasha Avenue, Accra, Ghana</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 text-[#B34E28] shrink-0" aria-hidden="true" />
                    <a href="tel:+233244100001" className="font-medium hover:text-[#0E4A46] hover:underline">
                      +233 24 410 0001
                    </a>
                  </li>
                  <li className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 text-[#B34E28] shrink-0" aria-hidden="true" />
                    <a href="mailto:info@tewuhospitality.gh" className="font-medium hover:text-[#0E4A46] hover:underline">
                      info@tewuhospitality.gh
                    </a>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 text-[#B34E28] shrink-0" aria-hidden="true" />
                    <span>Visiting &amp; Tours: Daily, 08:00 – 20:00 (GMT)</span>
                  </li>
                </ul>

                <a
                  href="https://maps.app.goo.gl/8b1irWJBDijt8i5H6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835]"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open in Google Maps</span>
                </a>
              </div>

              <div className="overflow-hidden rounded-[14px] border border-[#DFD6C5] h-[240px] sm:h-[280px] bg-[#F2ECE0]">
                <iframe
                  title="Tewu Hospitality on Kinshasha Avenue, Accra"
                  src="https://maps.google.com/maps?q=5.637792,-0.165228&z=16&output=embed"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
