import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tradebit — Market, made clear",
  description: "A focused trading workspace for the markets that matter to you.",
  icons: { icon: "/tradebit-mark.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
