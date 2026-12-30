"use client";

import { ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { setLang, useApp } from "@/lib/store";
import { Ready, usePageTitle } from "./Ready";

export function Logo({ compact = false }: { compact?: boolean }) {
  // Three semesters, the last one still open.
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <rect x="1" y="9" width="6" height="14" rx="1.5" fill="var(--color-tone-0)" />
        <rect x="9" y="4" width="6" height="19" rx="1.5" fill="var(--color-tone-2)" />
        <rect x="17.75" y="9.75" width="4.5" height="12.5" rx="1" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />
      </svg>
      <span className={compact ? "max-sm:sr-only" : ""}>StudyPlanner</span>
    </span>
  );
}

export function LanguageSwitch() {
  const { lang, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className="flex text-sm font-semibold">
      {(["en", "de"] satisfies Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={l === "de" ? "Deutsch" : "English"}
          onClick={() => setLang(l)}
          className={`min-h-10 px-2 ${lang === l ? "text-ink underline decoration-action decoration-3 underline-offset-6" : "text-muted hover:text-ink"}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { pack } = useApp();
  const { t, about } = useI18n();
  const nav = [
    ["/overview", t.nav.overview],
    ["/plan", t.nav.plan],
    ["/check", t.nav.check],
    ["/simulation", t.nav.simulation],
    ["/modules", t.nav.modules],
    ...(pack.data.deadlines?.length ? [["/dates", t.nav.dates]] : []),
    ...(pack.data.checklist?.length ? [["/start", t.nav.start]] : []),
  ];
  return (
    <>
      <Ready />
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">
        {t.nav.skip}
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-x-8 px-4 md:px-8">
          <Link href="/" className="py-4">
            <Logo compact />
          </Link>
          <nav
            aria-label={t.nav.label}
            className="order-last -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 xl:order-none xl:mx-0 xl:w-auto xl:px-0"
          >
            <ul className="flex gap-5">
              {nav.map(([href, label]) => {
                const active = path === href || (href === "/modules" && path === "/module");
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
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <Link href="/#degree" className="btn min-w-0 px-3" title={t.nav.program} aria-label={`${t.nav.program}: ${about(pack.data).short}`}>
              <span className="max-w-[9.5rem] truncate sm:max-w-[14rem] xl:max-w-[10rem] 2xl:max-w-[18rem]">{about(pack.data).short}</span>
              <ChevronsUpDown size={15} aria-hidden className="shrink-0 text-muted" />
            </Link>
            <LanguageSwitch />
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto max-w-[110rem] px-4 py-8 md:px-8">
        {children}
      </main>
    </>
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  usePageTitle(title);
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold break-words hyphens-auto">{title}</h1>
        {children && <p className="mt-1.5 max-w-[68ch] text-muted">{children}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="panel max-w-xl p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-1 text-muted">{text}</p>
    </div>
  );
}
