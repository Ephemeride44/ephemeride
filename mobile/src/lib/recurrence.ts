// Repris du site (src/lib/recurrence.ts) : garder les deux en phase.
import { daysOfWeek, fromISODate, toISODate } from "@/lib/dates";

/** Récurrence hebdomadaire. Jours au format `getDay()` : 0 = dimanche … 6 = samedi. */
export interface RecurrenceRule {
  interval: number;
  weekdays: number[];
  startDate: string;
  endDate: string;
}

/**
 * Dates des occurrences. Les semaines sont des tranches de 7 jours comptées
 * depuis la date de début, et non depuis le lundi.
 */
export function occurrenceDates({ interval, weekdays, startDate, endDate }: RecurrenceRule): string[] {
  if (!startDate || !endDate || endDate < startDate) return [];
  const step = Math.max(1, Math.floor(interval) || 1);
  const dates: string[] = [];
  const cursor = fromISODate(startDate);
  // Borne de sécurité : une dizaine d'années.
  for (let day = 0; day < 4000; day++) {
    const key = toISODate(cursor);
    if (key > endDate) break;
    if (weekdays.includes(cursor.getDay()) && Math.floor(day / 7) % step === 0) dates.push(key);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/** "Toutes les 2 semaines, le mercredi et jeudi" */
export function describeRecurrence(rule?: { interval: number; weekdays: number[] } | null): string | null {
  if (!rule) return null;
  const rhythm = rule.interval > 1 ? `Toutes les ${rule.interval} semaines` : "Toutes les semaines";
  const days = [1, 2, 3, 4, 5, 6, 0].filter((d) => rule.weekdays?.includes(d)).map((d) => daysOfWeek[d]);
  if (days.length === 0) return rhythm;
  const last = days.pop();
  return `${rhythm}, le ${days.length ? `${days.join(", ")} et ` : ""}${last}`;
}
