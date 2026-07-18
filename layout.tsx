import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PERSONALIZED AI FITNESS AND NUTRION COACH",
  description: "Personalised AI fitness & nutrition coach",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-brand-bg text-white"> {children} </body>
    </html>
  );
}
