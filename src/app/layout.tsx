import type { Metadata } from "next";
import { Geom, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geom = Geom({ variable: "--font-geom", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Harpis", template: "%s · Harpis" },
  description: "Da reunião à entrega, sem perder de onde cada coisa veio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" className={`${inter.variable} ${geom.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
