import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CL-MVP Policy Builder",
  description: "Commercial insurance policy builder MVP"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
