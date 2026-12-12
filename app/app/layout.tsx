import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Price of Connection · OrbitX dashboard",
  description: "Satellites, Pakistan, cables, the atmosphere and the future of orbit, in five dashboard pages.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
