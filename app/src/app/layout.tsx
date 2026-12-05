import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { SiteNav } from "@/components/site-nav"
import "./globals.css"

export const metadata: Metadata = {
  title: "The Price of Connection",
  description: "Satellites connect us, and that connection has a price. A data visualization project on satellite connectivity, orbital crowding and the atmosphere.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <div className="text-sm font-semibold tracking-tight">The Price of Connection</div>
              <div className="text-xs text-muted-foreground">Satellites connect us. That connection has a price.</div>
            </div>
            <SiteNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t">
          <div className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground">
            OrbitX · Hira Naseer, Malaika Noor, Malaika Salam · DS 360 Data Visualization, Air University Islamabad ·
            Data: CelesTrak SATCAT and GP, World Bank, TeleGeography, Kaggle (All Space Missions from 1957), AGU, MIT.
          </div>
        </footer>
      </body>
    </html>
  )
}
