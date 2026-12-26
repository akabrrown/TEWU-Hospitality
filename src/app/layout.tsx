import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Tewu Hospitality — Student Hostel Management System",
    template: "%s | Tewu Hospitality HMS",
  },
  description:
    "Apply for accommodation, view live bed availability, pay via Mobile Money, and manage hostel operations at Tewu Hospitality.",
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
