// Repris du site (src/lib/utils.ts) : garder les deux en phase.

export const daysOfWeek = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const monthNames = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export const monthNamesShort = [
  "JAN.", "FÉV.", "MAR.", "AVR.", "MAI", "JUIN", "JUIL.", "AOÛT", "SEP.", "OCT.", "NOV.", "DÉC.",
];

export interface EventTimes {
  start_at?: string | null;
  end_at?: string | null;
}

/**
 * Lit un horodatage Postgres sans fuseau ("2025-05-21T16:30:00") comme une heure
 * locale. `new Date(value)` l'interpréterait différemment selon le moteur.
 */
export function parseLocalDateTime(value?: string | null): Date | null {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
}

/** Formate une date locale en `AAAA-MM-JJ`. */
export function toISODate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Date locale depuis une clé `AAAA-MM-JJ`. */
export function fromISODate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const today = (): string => toISODate(new Date());

export const addMonths = (month: Date, count: number): Date =>
  new Date(month.getFullYear(), month.getMonth() + count, 1);

/** Heure en français : "16h30". */
export const formatTime = (date: Date): string => `${date.getHours()}h${String(date.getMinutes()).padStart(2, "0")}`;

/** "mercredi 21 mai" */
export const formatDayMonth = (date: Date): string =>
  `${daysOfWeek[date.getDay()]} ${date.getDate()} ${monthNames[date.getMonth()]}`;

/** "mercredi 21 mai 2025" */
export const formatDate = (date: Date): string => `${formatDayMonth(date)} ${date.getFullYear()}`;

/** Horaire d'un événement : "19h30 — 22h00". Vide si l'heure n'est pas renseignée. */
export function formatTimes(event: EventTimes): string {
  const start = parseLocalDateTime(event.start_at);
  const end = parseLocalDateTime(event.end_at);
  if (!start) return "";
  // Minuit sans heure de fin : heure non renseignée (anciens événements).
  if (start.getHours() === 0 && start.getMinutes() === 0 && !end) return "";
  return end ? `${formatTime(start)} — ${formatTime(end)}` : formatTime(start);
}

/** "aujourd'hui à 14h12", "hier à 9h05", "mercredi 21 mai 2025 à 18h00" */
export function formatUpdatedAt(value: string | null, now = new Date()): string | null {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  const day = days === 0 ? "aujourd'hui" : days === 1 ? "hier" : formatDate(date);
  return `${day} à ${formatTime(date)}`;
}

/** "il y a 3 h" */
export function relativeTime(value: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}
