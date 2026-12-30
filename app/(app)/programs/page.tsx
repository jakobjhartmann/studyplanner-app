"use client";

import { AddDegree } from "@/components/AddDegree";
import { BeginPlan } from "@/components/BeginPlan";
import { PageTitle } from "@/components/Shell";
import { useI18n } from "@/lib/i18n";
import { removeOwnPack, switchPack, useApp, useOwnPacks } from "@/lib/store";
import { PACKS } from "@/packs/registry";

type Item = { key: string; degree: string; university: string; short: string; own?: boolean };

export default function ProgramsPage() {
  const { packKey } = useApp();
  const { t } = useI18n();
  const own = useOwnPacks();
  return (
    <>
      <PageTitle title={t.programs.title}>{t.programs.lead}</PageTitle>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="grid gap-8">
          <PackList title={t.programs.available} items={PACKS.map((p) => ({ ...p, key: p.id }))} />
          {own.length > 0 && <PackList title={t.programs.own} items={own.map((p) => ({ ...p, own: true }))} />}
          <BeginPlan key={packKey} />
        </div>
        <AddDegree />
      </div>
    </>
  );
}

function PackList({ title, items }: { title: string; items: Item[] }) {
  const { packKey } = useApp();
  const { t } = useI18n();
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">{title}</h2>
      <ul className="panel divide-y divide-line">
        {items.map((p) => {
          const active = p.key === packKey;
          return (
            <li key={p.key} data-pack={p.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{p.degree}</p>
                <p className="text-[0.9375rem] text-muted">{p.university}</p>
              </div>
              <div className="flex items-center gap-3">
                {p.own && (
                  <button
                    type="button"
                    className="text-[0.9375rem] font-semibold text-alert hover:underline"
                    onClick={() => window.confirm(t.programs.removeConfirm(p.degree)) && void removeOwnPack(p.key)}
                  >
                    {t.programs.remove}
                  </button>
                )}
                {active ? (
                  <span className="font-semibold text-action">{t.programs.active}</span>
                ) : (
                  <button type="button" className="btn" onClick={() => void switchPack(p.key)}>
                    {t.programs.open}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
