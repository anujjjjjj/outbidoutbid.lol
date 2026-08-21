import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import VemetricInit from "@/components/VemetricInit";

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://outbidoutbid.lol"),
  title: "outbidoutbid.lol",
  description: "outbid.lol's #1 costs $1,008. Ours costs more. That's the whole idea.",
  openGraph: {
    title: "outbidoutbid.lol",
    description: "outbid.lol's #1 costs $1,008. Ours costs more. That's the whole idea.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <VemetricInit />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
