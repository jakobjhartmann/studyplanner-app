import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { PageTitle } from "@/components/Shell";
import { MODULES } from "@/lib/domain/catalog";

export const metadata: Metadata = { title: "Module" };

export default function ModulesPage() {
  return (
    <>
      <PageTitle title="Module">
        Alle {MODULES.length} Module der PO 2022. Durchfallquoten und Noten stammen aus den Prüfungsstatistiken WiSe 22/23 bis SoSe
        25.
      </PageTitle>
      <Catalog />
    </>
  );
}
