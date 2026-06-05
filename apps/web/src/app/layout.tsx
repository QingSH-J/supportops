import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SupportOps Agent",
  description:
    "An AI support agent for knowledge-grounded answers, tickets, traces, and evaluation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
