import { monthNames, parseLocalDateTime, toISODate } from "@/lib/dates";
import type { AgendaEvent } from "@/lib/types";

/** Lignes de la liste : un séparateur par mois, puis les événements. */
export type AgendaRow =
  /** Titre qui ouvre ou ferme les événements passés. */
  | { kind: "past-toggle"; key: string }
  | { kind: "month"; key: string; label: string }
  | { kind: "event"; key: string; event: AgendaEvent; start: Date; firstOfDay: boolean; past: boolean };

/** Aplati les événements, déjà triés par date, en lignes de liste. */
export function agendaRows(events: AgendaEvent[], past = false): AgendaRow[] {
  // Un même mois peut apparaître des deux côtés d'aujourd'hui.
  const prefix = past ? "past:" : "";
  const rows: AgendaRow[] = [];
  let month = "";
  let day = "";
  for (const event of events) {
    const start = parseLocalDateTime(event.start_at);
    if (!start) continue;
    const label = `${monthNames[start.getMonth()]} ${start.getFullYear()}`;
    if (label !== month) rows.push({ kind: "month", key: `${prefix}${label}`, label });
    const key = toISODate(start);
    rows.push({ kind: "event", key: `${prefix}${event.id}`, event, start, firstOfDay: key !== day, past });
    month = label;
    day = key;
  }
  return rows;
}

/** Événements par jour (`AAAA-MM-JJ`), triés par heure de début. */
export function eventsByDay(events: AgendaEvent[]): Map<string, AgendaEvent[]> {
  const days = new Map<string, AgendaEvent[]>();
  for (const event of [...events].sort((a, b) => (a.start_at ?? "").localeCompare(b.start_at ?? ""))) {
    const start = parseLocalDateTime(event.start_at);
    if (!start) continue;
    const key = toISODate(start);
    days.set(key, [...(days.get(key) ?? []), event]);
  }
  return days;
}
