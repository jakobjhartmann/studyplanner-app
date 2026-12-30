import type { Metadata } from "next";
import { Guide } from "@/components/Guide";
import { PageTitle } from "@/components/Shell";

export const metadata: Metadata = { title: "Erstes Semester" };

export default function FirstSemesterPage() {
  return (
    <>
      <PageTitle title="Erstes Semester">Acht Dinge, die vor und in den ersten Wochen anstehen. Hak ab, was erledigt ist.</PageTitle>
      <Guide />
    </>
  );
}
