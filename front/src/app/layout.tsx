import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { WalletContextProvider } from "@/components/WalletContextProvider";
import WalletButton from "@/components/WalletButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Solana Subastas",
  description: "Subastas on-chain con Anchor + Solana",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900">
        <WalletContextProvider>
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
              <div className="flex items-center gap-4">
                <Link href="/" className="text-lg font-semibold text-slate-900">
                  Solana Subastas
                </Link>
                <Link href="/crear" className="text-sm text-slate-700 hover:text-slate-900">
                  Crear
                </Link>
              </div>
              <WalletButton />
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        </WalletContextProvider>
      </body>
    </html>
  );
}
