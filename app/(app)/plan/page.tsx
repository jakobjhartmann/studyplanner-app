"use client";

import { Printer, Undo2 } from "lucide-react";
import Link from "next/link";
import { ImportDialog } from "@/components/ImportDialog";
import { Planner } from "@/components/Planner";
import { PageTitle } from "@/components/Shell";
import { useI18n } from "@/lib/i18n";
import { resetDemo, undo, useApp, useCanUndo } from "@/lib/store";

export default function PlanPage() {
  const { pack, demo } = useApp();
  const { t } = useI18n();
  const canUndo = useCanUndo();
  return (
    <>
      <PageTitle
        title={t.plan.title}
        actions={
          <>
            <button type="button" className="btn" onClick={undo} disabled={!canUndo}>
              <Undo2 size={16} aria-hidden /> {t.plan.undo}
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              <Printer size={16} aria-hidden /> {t.plan.print}
            </button>
            {pack.data.transcript === "muenster" && <ImportDialog />}
          </>
        }
      >
        {demo && pack.data.demo && (
          <>
            {t.plan.demoBadge(pack.data.demo.name)}{" "}
            <Link href="/programs#begin" className="link">
              {t.plan.ownPlan}
            </Link>
            {" / "}
            <button type="button" className="link" onClick={resetDemo}>
              {t.plan.resetDemo}
            </button>
          </>
        )}
      </PageTitle>
      <Planner />
    </>
  );
}
