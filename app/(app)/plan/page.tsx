import type { Metadata } from "next";
import { ImportDialog } from "@/components/ImportDialog";
import { Planner } from "@/components/Planner";
import { PageTitle } from "@/components/Shell";
import { PlanActions } from "@/components/PlanActions";

export const metadata: Metadata = { title: "Semesterplan" };

export default function PlanPage() {
  return (
    <>
      <PageTitle
        title="Semesterplan"
        actions={
          <>
            <PlanActions />
            <ImportDialog />
          </>
        }
      />
      <Planner />
    </>
  );
}
