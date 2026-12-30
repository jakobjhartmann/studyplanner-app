/** A study pack with the lookups the rest of the app needs. Everything specific to a degree comes from here. */
import { GERMAN_GRADES } from "../pack/defaults";
import type { PackData, PackFile } from "../pack/schema";
import type { Term } from "./types";

export type Area = PackData["areas"][number];
export type Module = PackData["modules"][number];
export type ExamStatistic = NonNullable<PackData["statistics"]>[string][number];
export type Deadline = NonNullable<PackData["deadlines"]>[number];
export type ChecklistStep = NonNullable<PackData["checklist"]>[number];

export type Pack = {
  data: PackData;
  modules: Module[];
  areas: Area[];
  total: number;
  perSemester: number;
  /** The load from which a semester counts as too full. Higher than `perSemester` if the official curriculum is. */
  heaviest: number;
  /** Best first. */
  grades: number[];
  /** Passing grades, then the failing one. Matches the counts in the statistics. */
  gradeSteps: number[];
  has: (moduleId: string) => boolean;
  module: (moduleId: string) => Module;
  area: (areaId: string) => Area;
  /** Position of the area. Decides its colour. */
  tone: (areaId: string) => number;
  /** Modules that build on the given one. */
  dependentsOf: (moduleId: string) => Module[];
  statistics: (moduleId: string) => ExamStatistic[];
  /** Usually the credits. 0 for ungraded modules. */
  weight: (moduleId: string) => number;
  /** Share of the final grade, 0 to 1. */
  share: (moduleId: string) => number;
  curriculumAllows: (start: Term, prerequisite: string, moduleId: string) => boolean;
};

export function createPack(file: PackFile): Pack {
  const data: PackData = { ...file, grades: file.grades ?? GERMAN_GRADES };
  const modules = new Map(data.modules.map((m) => [m.id, m]));
  const areas = new Map(data.areas.map((a, i) => [a.id, { area: a, tone: i }]));
  const statistics = new Map(Object.entries(data.statistics ?? {}));

  const moduleById = (id: string) => {
    const found = modules.get(id);
    if (!found) throw new Error(`Unknown module: ${id}`);
    return found;
  };
  const weight = (id: string) => moduleById(id).gradeWeight ?? moduleById(id).credits;

  const official = Object.values(data.curriculum ?? {}).flatMap((semesters) =>
    (semesters ?? []).map((ids) => ids.reduce((sum, id) => sum + moduleById(id).credits, 0)),
  );

  return {
    data,
    modules: data.modules,
    areas: data.areas,
    total: data.credits.total,
    perSemester: data.credits.perSemester,
    heaviest: Math.max(data.credits.perSemester, ...official),
    grades: data.grades.passing,
    gradeSteps: [...data.grades.passing, data.grades.fail],
    has: (id) => modules.has(id),
    module: moduleById,
    area: (id) => areas.get(id)!.area,
    tone: (id) => areas.get(id)!.tone,
    dependentsOf: (id) => data.modules.filter((m) => m.requires?.modules.includes(id)),
    statistics: (id) => statistics.get(id) ?? [],
    weight,
    share: (id) => weight(id) / (data.credits.gradeWeightTotal ?? data.credits.total),
    /**
     * Handbooks recommend some modules "before" others that their own curriculum places in the same or a
     * later semester. Where the official plan breaks the recommendation, so may the student.
     */
    curriculumAllows: (start, prerequisite, id) => {
      const plan = data.curriculum?.[start] ?? [];
      const at = (m: string) => plan.findIndex((semester) => semester.includes(m));
      const [before, after] = [at(prerequisite), at(id)];
      return before !== -1 && after !== -1 && before >= after;
    },
  };
}
