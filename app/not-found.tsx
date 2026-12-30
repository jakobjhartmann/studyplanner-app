"use client";

import Link from "next/link";
import { Ready } from "@/components/Ready";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <Ready />
      <h1 className="text-3xl font-bold">{t.missing.title}</h1>
      <p className="mt-3 text-muted">{t.missing.text}</p>
      <Link href="/plan" className="btn btn-primary mt-6">
        {t.missing.action}
      </Link>
    </main>
  );
}
