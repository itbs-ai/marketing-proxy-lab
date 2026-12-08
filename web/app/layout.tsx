import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Nexus Corp — marketing proxy demo",
  description: "Demo customer site with Snoika path proxy on localhost:3000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}