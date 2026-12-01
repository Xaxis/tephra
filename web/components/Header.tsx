"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "../lib/site";
import { Mark } from "./Mark";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: close the menu on navigation
  useEffect(() => setOpen(false), [path]);
  const current = (href: string) =>
    path === href || path.startsWith(`${href}/`) ? "page" : undefined;
  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand" aria-label="Tephra, home">
          <Mark />
          <span className="brand-word">Tephra</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)} title={n.hint}>
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="icon-button menu-button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close the menu" : "Open the menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            {open ? (
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M3 6h14M3 10h14M3 14h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
        <ThemeToggle />
      </header>
      <nav id="mobile-nav" className="mobile-nav" data-open={open} aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={current(n.href)}>
            {n.label}
            <span>{n.hint}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
