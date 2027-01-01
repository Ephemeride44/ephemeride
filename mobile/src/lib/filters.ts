import { formatDepartment } from "@/lib/departments";
import type { AgendaEvent, Category } from "@/lib/types";

/** Filtres de l'agenda. Null : tout afficher. */
export interface Filters {
  department: string | null;
  category: string | null;
}

export const NO_FILTERS: Filters = { department: null, category: null };

export const hasFilters = (filters: Filters): boolean => Boolean(filters.department || filters.category);

export const applyFilters = (events: AgendaEvent[], { department, category }: Filters): AgendaEvent[] =>
  events.filter(
    (event) =>
      (!department || event.location_department === department) &&
      (!category || event.category_ids.includes(category)),
  );

export interface Option {
  value: string;
  label: string;
}

/** Options présentes parmi les événements : on ne propose pas un filtre sans résultat. */
export function filterOptions(events: AgendaEvent[], categories: Category[]): Record<keyof Filters, Option[]> {
  const departments = [...new Set(events.map((e) => e.location_department?.trim()).filter((d): d is string => !!d))];
  const used = new Set(events.flatMap((e) => e.category_ids));
  return {
    department: departments.sort().map((code) => ({ value: code, label: formatDepartment(code) })),
    category: categories.filter((c) => used.has(c.id)).map((c) => ({ value: c.id, label: c.name })),
  };
}
