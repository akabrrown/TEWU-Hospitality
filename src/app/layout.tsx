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
        {children}
      </body>
    </html>
  );
}
