"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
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
  const [open, setOpen] = useState(false)
  const item = (href: string) => cn("rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-accent",
    path === href && "bg-accent text-primary font-medium")
  return (
    <>
      {/* Desktop and tablet: inline links */}
      <nav className="hidden md:flex flex-wrap gap-1 text-sm">
        {LINKS.map((l) => <Link key={l.href} href={l.href} className={item(l.href)}>{l.label}</Link>)}
      </nav>
      {/* Phones: menu button with a drop-down panel */}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="ml-auto grid size-9 place-items-center rounded-md border bg-white text-foreground md:hidden">
        {open ? <X className="size-4" /> : <Menu className="size-4" />}
      </button>
      {open && (
        <nav id="mobile-nav" className="absolute inset-x-0 top-full border-b bg-white shadow-sm md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 text-sm">
            {LINKS.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={cn(item(l.href), "py-2.5")}>{l.label}</Link>)}
          </div>
        </nav>
      )}
    </>
  )
}
