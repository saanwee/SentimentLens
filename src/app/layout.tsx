import type { Metadata } from "next";
import { Source_Sans_3, Nunito_Sans } from "next/font/google";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "SentimentLens",
  description:
    "Turn any support conversation into a scored, auditable read on how the customer actually felt.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sourceSans.variable} ${nunitoSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
