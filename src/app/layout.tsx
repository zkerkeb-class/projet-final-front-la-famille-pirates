import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberAtlas - Global Cyber Attacks Monitor",
  description:
    "Interactive 3D globe visualization of worldwide cyber attacks in real-time",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">{children}</body>
    </html>
  );
}
