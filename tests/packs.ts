import { createPack } from "@/lib/domain/pack";
import { demoPlan } from "@/lib/domain/plan";
import type { PackData, PackFile } from "@/lib/pack/schema";
import data from "@/packs/muenster-bwl-2022.json";

export const muenster = createPack(data as PackFile);
/** A fresh copy, so a test may change it. */
export const lena = () => structuredClone(demoPlan(muenster)!);

/** The smallest pack of a different shape: three areas, other credits and grades, nothing optional. */
export const tiny = (): PackData => ({
  format: "studypack/1",
  id: "test-art-2030",
  university: "Test University",
  degree: "B.A. Art",
  short: "Art",
  regulation: "2030",
  credits: { total: 60, perSemester: 20 },
  grades: { passing: [1, 2, 3], fail: 4 },
  areas: [
    { id: "core", name: "Core", short: "Core", credits: 30 },
    { id: "free", name: { de: "Wahl", en: "Electives" }, short: "Free", credits: 20 },
    { id: "thesis", name: "Thesis", short: "Thesis", credits: 10 },
  ],
  modules: [
    { id: "a", name: "Drawing", credits: 15, area: "core", term: "winter" },
    { id: "b", name: "Painting", credits: 15, area: "core", requires: { type: "required", modules: ["a"] } },
    { id: "c", name: "Film", credits: 20, area: "free", gradeWeight: 0 },
    { id: "t", name: "Thesis", credits: 10, area: "thesis" },
  ],
  sources: [{ title: "Handbook" }],
  retrieved: "2030-01-01",
});
