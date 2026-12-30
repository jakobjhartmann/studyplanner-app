"use client";

import { Printer, Undo2 } from "lucide-react";
import Link from "next/link";
import { ImportDialog } from "@/components/ImportDialog";
import { Planner } from "@/components/Planner";
import { PageTitle } from "@/components/Shell";
import { useI18n } from "@/lib/i18n";
import { openOwnPlan, resetDemo, undo, useApp, useCanUndo } from "@/lib/store";

export default function PlanPage() {
  const { pack, demo, hasPlan } = useApp();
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
            {/* Next to a plan of one's own the example is only there to look at. */}
            {!(demo && hasPlan) && <ImportDialog />}
          </>
        }
      >
        {demo && pack.data.demo && (
          <>
            {t.plan.demoBadge(pack.data.demo.name)}{" "}
            <span className="no-print">
              {hasPlan ? (
                <button type="button" className="link" onClick={() => void openOwnPlan()}>
                  {t.plan.backToOwn}
                </button>
              ) : (
                <Link href="/#degree" className="link">
                  {t.plan.ownPlan}
                </Link>
              )}
              {" / "}
              <button type="button" className="link" onClick={resetDemo}>
                {t.plan.resetDemo}
              </button>
            </span>
          </>
        )}
      </PageTitle>
      <Planner />
    </>
  );
}
