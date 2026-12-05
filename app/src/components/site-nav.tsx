"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/connected", label: "Connectivity" },
  { href: "/crowded", label: "Orbital crowding" },
  { href: "/atmosphere", label: "Atmosphere" },
  { href: "/methods", label: "Methods" },
]

export function SiteNav() {
  const path = usePathname()
  return (
    <nav className="flex flex-wrap gap-1 text-sm">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          className={cn("rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-accent",
            path === l.href && "bg-accent text-primary font-medium")}>
          {l.label}
        </Link>
      ))}
    </nav>
  )
}
