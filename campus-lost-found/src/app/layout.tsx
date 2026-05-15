import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FoundU — Campus Lost & Found",
  description: "Post lost items, report finds, get smart matches. Built for students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <main className="mx-auto min-h-dvh max-w-3xl px-4 pb-24 pt-6 md:pb-8 md:pt-20">
          {children}
        </main>
        <Nav />
      </body>
    </html>
  );
}
