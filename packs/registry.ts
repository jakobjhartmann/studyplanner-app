/** Written by `npm run packs`. Do not edit. */
import type { PackData, PackFile } from "@/lib/pack/schema";

export type PackMeta = Pick<PackData, "id" | "university" | "degree" | "short" | "regulation" | "english" | "validFor"> & { modules: number };

export const PACKS: (PackMeta & { load: () => Promise<PackFile> })[] = [
  { ...{"id":"muenster-bwl-2022","university":"Universität Münster","degree":"B.Sc. Betriebswirtschaftslehre","short":"BWL, Uni Münster","regulation":"PO 2022","english":{"university":"University of Münster","degree":"B.Sc. Business Administration","short":"Business, Münster","regulation":"Exam regulations 2022"},"validFor":{"from":"2022-2","until":"2026-1"},"modules":100}, load: () => import("./muenster-bwl-2022.json").then((m) => m.default as PackFile) },
  { ...{"id":"heidelberg-informatik-2015","university":"Universität Heidelberg","degree":"B.Sc. Informatik (Fachanteil 100 %)","short":"Informatik, Uni Heidelberg","regulation":"PO vom 26.03.2015, geändert am 29.09.2021 und 05.10.2022","english":{"university":"Heidelberg University","degree":"B.Sc. Computer Science (single major)","short":"Computer Science, Heidelberg","regulation":"Exam regulations 2015, amended 2021 and 2022"},"modules":117}, load: () => import("./heidelberg-informatik-2015.json").then((m) => m.default as PackFile) },
];
