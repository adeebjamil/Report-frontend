import type { Metadata } from "next";
/* eslint-disable @next/next/no-page-custom-font */
import "./globals.css";
import "./styles.css";

export const metadata: Metadata = {
  title: "DevBrain — Engineering Intelligence Platform",
  description: "A scalable multi-project memory, documentation, and developer intelligence system.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700;800;900&family=Roboto:wght@300;400;500;700;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
