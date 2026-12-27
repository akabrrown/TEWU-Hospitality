import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Tewu Hospitality | Student Residence in Accra",
    template: "%s | Tewu Hospitality",
  },
  description:
    "Book a room, check open beds, and submit bank payments at Tewu Hospitality on Kinshasha Avenue, Accra.",
  manifest: "/manifest.webmanifest",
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
    <html lang="en" data-scroll-behavior="smooth">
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
