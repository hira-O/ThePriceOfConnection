"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/connected", label: "A · Connected" },
  { href: "/crowded", label: "B · Crowded" },
  { href: "/atmosphere", label: "C · Atmosphere" },
  { href: "/methods", label: "Methods" },
]

export function SiteNav() {
  const path = usePathname()
  return (
    <nav className="flex flex-wrap gap-1 text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={cn("rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-accent",
            path === l.href && "bg-accent text-foreground")}>
          {l.label}
        </Link>
      ))}
    </nav>
  )
}
