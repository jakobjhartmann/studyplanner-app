"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_STUDENT } from "@/lib/demo";
import { resetDemo } from "@/lib/store";

const NAV = [
  { href: "/uebersicht", label: "Übersicht" },
  { href: "/plan", label: "Semesterplan" },
  { href: "/abschluss", label: "Abschluss-Check" },
  { href: "/simulation", label: "Simulation" },
  { href: "/module", label: "Module" },
  { href: "/termine", label: "Termine" },
  { href: "/erstes-semester", label: "Erstes Semester" },
];

export function Logo() {
  // Three semesters, the last one still open.
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <rect x="1" y="9" width="6" height="14" rx="1.5" fill="var(--color-bwl)" />
        <rect x="9" y="4" width="6" height="19" rx="1.5" fill="var(--color-methoden)" />
        <rect x="17.75" y="9.75" width="4.5" height="12.5" rx="1" fill="none" stroke="var(--color-action)" strokeWidth="1.5" />
      </svg>
      StudyPlanner
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <>
      <a href="#inhalt" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">
        Zum Inhalt
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-x-9 px-4 md:px-8">
          <Link href="/" className="py-4">
            <Logo />
          </Link>
          <nav aria-label="Hauptnavigation" className="order-last -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 xl:order-none xl:mx-0 xl:w-auto xl:px-0">
            <ul className="flex gap-6">
              {NAV.map(({ href, label }) => {
                const active = path === href || path.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`block border-b-3 py-4 text-[0.9375rem] whitespace-nowrap ${active ? "border-action font-bold" : "border-transparent text-muted hover:text-ink"}`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline xl:hidden min-[1400px]:inline" title="Lena ist erfunden, ihre Module sind echt">Demoprofil {DEMO_STUDENT.name}</span>
            <button type="button" className="btn" onClick={resetDemo} title="Zurück zum Ausgangszustand">
              <RotateCcw size={15} aria-hidden /> Zurücksetzen
            </button>
          </div>
        </div>
      </header>
      <main id="inhalt" className="mx-auto max-w-[110rem] px-4 py-8 md:px-8">
        {children}
      </main>
    </>
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {children && <p className="mt-1.5 max-w-[68ch] text-muted">{children}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
