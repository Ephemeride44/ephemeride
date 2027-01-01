import { today } from "@/lib/dates";
import { uploadImage, type PickedImage } from "@/lib/image";
import { occurrenceDates } from "@/lib/recurrence";
import { supabase } from "@/lib/supabase";
import { formatCity, formatPrice } from "@/lib/text";

export interface Proposal {
  name: string;
  recurring: boolean;
  /** Date de l'événement, ou première date d'une récurrence. */
  date: string;
  /** Dernière date d'une récurrence. */
  endDate: string;
  interval: number;
  weekdays: number[];
  startTime: string;
  endTime: string;
  place: string;
  city: string;
  department: string | null;
  price: string;
  audience: string;
  url: string;
  categoryIds: string[];
  cover: PickedImage | null;
  contactName: string;
  contactEmail: string;
}

export const EMPTY_PROPOSAL: Proposal = {
  name: "",
  recurring: false,
  date: "",
  endDate: "",
  interval: 1,
  weekdays: [],
  startTime: "",
  endTime: "",
  place: "",
  city: "",
  department: null,
  price: "",
  audience: "",
  url: "",
  categoryIds: [],
  cover: null,
  contactName: "",
  contactEmail: "",
};

/** Dates où l'événement a lieu. */
export const proposalDates = (p: Proposal): string[] =>
  p.recurring
    ? occurrenceDates({ interval: p.interval, weekdays: p.weekdays, startDate: p.date, endDate: p.endDate })
    : [p.date].filter(Boolean);

/** Ce qui empêche l'envoi, en une phrase. Null si tout est bon. */
export function proposalProblem(p: Proposal): string | null {
  const missing = [
    !p.name.trim() && "le nom",
    !p.date && (p.recurring ? "la date de début" : "la date"),
    p.recurring && !p.endDate && "la date de fin",
    p.recurring && p.weekdays.length === 0 && "les jours",
    !p.startTime && "l'heure de début",
    !p.department && "le département",
  ].filter(Boolean);
  if (missing.length > 0) return `Il manque ${missing.join(", ")}.`;
  if (p.date < today()) return "La date est déjà passée.";
  if (p.recurring && p.endDate < p.date) return "La date de fin précède la date de début.";
  if (proposalDates(p).length === 0) return "Aucune date ne correspond à cette récurrence.";
  return null;
}

/** Adresse web saisie, complétée de `https://` si besoin. */
function normalizeUrl(url: string): string | null {
  const text = url.trim();
  if (!text) return null;
  return /^https?:\/\//i.test(text) ? text : `https://${text}`;
}

/** Lignes à insérer dans `events`, une par date. */
export function proposalRows(p: Proposal, coverUrl: string | null, userId: string | null) {
  return proposalDates(p).map((date) => ({
    name: p.name.trim(),
    start_at: `${date}T${p.startTime}:00`,
    end_at: p.endTime ? `${date}T${p.endTime}:00` : null,
    location_place: p.place.trim() || null,
    location_city: formatCity(p.city) || null,
    location_department: p.department,
    price: formatPrice(p.price) || null,
    audience: p.audience.trim() || null,
    url: normalizeUrl(p.url),
    cover_url: coverUrl,
    category_ids: p.categoryIds,
    status: "pending",
    createdby: { name: p.contactName.trim(), email: p.contactEmail.trim() },
    created_by: userId,
  }));
}

/** Envoie la proposition, à valider par l'équipe. Rend le nombre de dates proposées. */
export async function submitProposal(p: Proposal, userId: string | null): Promise<number> {
  const coverUrl = p.cover && (await uploadImage(p.cover, "event-assets", "covers", 1600));
  const rows = proposalRows(p, coverUrl, userId);

  if (!p.recurring) {
    const { error } = await supabase.from("events").insert(rows);
    if (error) throw error;
    return rows.length;
  }

  const { data: recurrence, error: recurrenceError } = await supabase
    .from("event_recurrences")
    .insert({ frequency: "weekly", interval: p.interval, weekdays: p.weekdays, start_date: p.date, end_date: p.endDate })
    .select("id")
    .single();
  if (recurrenceError) throw recurrenceError;

  const { error } = await supabase.from("events").insert(rows.map((row) => ({ ...row, recurrence_id: recurrence.id })));
  if (error) {
    await supabase.from("event_recurrences").delete().eq("id", recurrence.id);
    throw error;
  }
  return rows.length;
}
