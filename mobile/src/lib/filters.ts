import { formatDepartment } from "@/lib/departments";
import type { AgendaEvent, Category } from "@/lib/types";

/** Filtres de l'agenda. Null ou liste vide : tout afficher. */
export interface Filters {
  department: string | null;
  /** Ids des catégories. Un événement qui en a au moins une est gardé. */
  categories: string[];
}

export const NO_FILTERS: Filters = { department: null, categories: [] };

export const hasFilters = (filters: Filters): boolean => Boolean(filters.department || filters.categories.length);

export const applyFilters = (events: AgendaEvent[], { department, categories }: Filters): AgendaEvent[] =>
  events.filter(
    (event) =>
      (!department || event.location_department === department) &&
      (categories.length === 0 || event.category_ids.some((id) => categories.includes(id))),
  );

export interface Option {
  value: string;
  label: string;
}

/** Options présentes parmi les événements, ou déjà cochées : on ne propose pas un filtre sans résultat. */
export function filterOptions(
  events: AgendaEvent[],
  categories: Category[],
  selected: string[] = [],
): Record<keyof Filters, Option[]> {
  const departments = [...new Set(events.map((e) => e.location_department?.trim()).filter((d): d is string => !!d))];
  const used = new Set([...selected, ...events.flatMap((e) => e.category_ids)]);
  return {
    department: departments.sort().map((code) => ({ value: code, label: formatDepartment(code) })),
    categories: categories.filter((c) => used.has(c.id)).map((c) => ({ value: c.id, label: c.name })),
  };
}
