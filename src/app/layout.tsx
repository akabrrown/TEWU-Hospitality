import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tewuhospitality.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tewu Hospitality | Student Residence in Accra",
    template: "%s | Tewu Hospitality",
  },
  description:
    "Book a room, check open beds, and submit bank payments at Tewu Hospitality on Kinshasha Avenue, Accra. Apply online in 4 simple steps.",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Tewu Hospitality | Student Residence in Accra",
    description:
      "Apply for a room at Tewu Hospitality, Kinshasha Avenue, Accra. Request a quote, pay by bank transfer, and get your room allocation.",
    url: "/",
    siteName: "Tewu Hospitality",
    images: [
      {
        url: "/front-night-view.jpg",
        width: 1200,
        height: 630,
        alt: "Front night view of Tewu Hospitality student residence in Accra",
      },
    ],
    locale: "en_GH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tewu Hospitality | Student Residence in Accra",
    description:
      "Apply for a room at Tewu Hospitality, Kinshasha Avenue, Accra. Request a quote, pay by bank transfer, and get your room allocation.",
    images: ["/front-night-view.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0E4A46",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="antialiased selection:bg-[#0E4A46] selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0E4A46] focus:shadow"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
