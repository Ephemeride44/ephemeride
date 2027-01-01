import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { DEPARTMENTS } from "@/lib/departments";
import { eventSlug, formatCityName, formatPrice, slugify } from "@/lib/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ephemeride.link";
const MAX_EVENTS_PER_CALL = 30;
const MAX_SEARCH_RESULTS = 100;

const departmentCodes = new Set(DEPARTMENTS.map((d) => d.code));

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format attendu : AAAA-MM-JJ")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "Cette date n'existe pas");

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format attendu : HH:MM");

const httpUrl = z
  .url({ protocol: /^https?$/, error: "URL http(s) attendue" })
  .max(2000);

const department = z
  .string()
  .refine((code) => departmentCodes.has(code), "Code de département inconnu");

const shortText = z.string().trim().min(1).max(200);

export const searchEventsSchema = z.object({
  from: isoDate.optional().describe("Premier jour inclus, AAAA-MM-JJ. Par défaut : aujourd'hui."),
  to: isoDate.optional().describe("Dernier jour inclus, AAAA-MM-JJ."),
  city: shortText.optional().describe("Commune, ex : Clisson"),
  department: department.optional().describe("Code du département, ex : 44"),
  query: shortText.optional().describe("Texte recherché dans le nom de l'événement"),
});

const proposedEventSchema = z.object({
  name: shortText.describe("Nom de l'événement, ex : Don du sang"),
  date: isoDate.describe("Jour de l'événement, AAAA-MM-JJ"),
  start_time: time.describe("Heure de début à Paris, HH:MM"),
  end_time: time
    .optional()
    .describe("Heure de fin à Paris, HH:MM. Si elle précède l'heure de début, la fin est le lendemain."),
  place: shortText.optional().describe("Nom du lieu, ex : Espace Bellevue"),
  city: shortText.describe("Commune, ex : Gétigné"),
  department: department.describe("Code du département, ex : 44"),
  price: shortText.optional().describe("Ex : gratuit, 5-8€, prix libre"),
  audience: shortText.optional().describe("Public visé, ex : tout public"),
  url: httpUrl.optional().describe("Page source de l'événement, la plus précise possible"),
  ticketing_url: httpUrl.optional().describe("Lien de billetterie"),
  force: z
    .boolean()
    .optional()
    .describe("Proposer même si un événement semblable existe. À n'utiliser qu'après vérification."),
});

export const proposeEventsSchema = z.object({
  events: z
    .array(proposedEventSchema)
    .min(1)
    .max(MAX_EVENTS_PER_CALL)
    .describe("Un élément par date : une collecte sur deux jours donne deux éléments."),
  proposer_name: shortText.optional().describe("Nom affiché aux modérateurs"),
});

type SearchInput = z.infer<typeof searchEventsSchema>;
type ProposedEvent = z.infer<typeof proposedEventSchema>;
type ProposeInput = z.infer<typeof proposeEventsSchema>;

type ProposalResult = {
  name: string;
  start_at: string;
  result: "proposed" | "duplicate" | "error";
  message?: string;
};

/** Jour courant à Paris : le serveur tourne en UTC. */
function todayInParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

function nextDay(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

/** Neutralise les jokers de LIKE dans une saisie. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Identifiant stable d'une proposition. Un agent qui repasse chaque semaine sur
 * la même page retombe sur le même id : la clé primaire refuse alors le doublon,
 * même si l'événement est encore en attente et donc illisible en anonyme.
 */
function stableEventId(event: ProposedEvent, startAt: string): string {
  const key = [startAt, slugify(event.city), event.url ?? slugify(event.name)].join("|");
  const hex = createHash("sha256").update(`ephemeride:${key}`).digest("hex");
  // Forme d'UUID v8 (RFC 9562) : contenu libre, version et variante fixées.
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export async function searchEvents(input: SearchInput) {
  const supabase = createServerSupabase();
  let query = supabase
    .from("events")
    .select(
      "id, name, start_at, end_at, location_place, location_city, location_department, price, audience, url, is_full, is_cancelled",
    )
    .eq("status", "accepted")
    .gte("start_at", input.from ?? todayInParis());
  if (input.to) query = query.lt("start_at", nextDay(input.to));
  if (input.city) query = query.ilike("location_city", escapeLike(input.city));
  if (input.department) query = query.eq("location_department", input.department);
  if (input.query) query = query.ilike("name", `%${escapeLike(input.query)}%`);

  const { data, error } = await query.order("start_at").limit(MAX_SEARCH_RESULTS);
  if (error) throw new Error(`Lecture de l'agenda impossible : ${error.message}`);

  return {
    events: data.map((event) => ({
      ...event,
      page: `${SITE_URL}/evenement/${eventSlug(event)}`,
    })),
    truncated: data.length === MAX_SEARCH_RESULTS,
  };
}

async function proposeEvent(event: ProposedEvent, proposerName: string): Promise<ProposalResult> {
  const supabase = createServerSupabase();
  const startAt = `${event.date}T${event.start_time}:00`;
  const base = { name: event.name, start_at: startAt };

  if (event.date < todayInParis()) {
    return { ...base, result: "error", message: "La date est passée." };
  }

  if (!event.force) {
    // Même horaire, puis même commune et même lieu, nom ou lien.
    const { data, error } = await supabase
      .from("events")
      .select("name, location_place, location_city, url")
      .eq("status", "accepted")
      .eq("start_at", startAt);
    if (error) return { ...base, result: "error", message: error.message };

    const same = data.find(
      (other) =>
        slugify(other.location_city) === slugify(event.city) &&
        (slugify(other.name) === slugify(event.name) ||
          (!!event.place && slugify(other.location_place) === slugify(event.place)) ||
          (!!event.url && other.url === event.url)),
    );
    if (same) {
      return { ...base, result: "duplicate", message: `Déjà dans l'agenda : « ${same.name} ».` };
    }
  }

  const endDate =
    event.end_time && event.end_time < event.start_time ? nextDay(event.date) : event.date;

  // Pas de `.select()` : une proposition en attente n'est pas relue en anonyme.
  const { error } = await supabase.from("events").insert({
    id: event.force ? randomUUID() : stableEventId(event, startAt),
    name: event.name,
    start_at: startAt,
    end_at: event.end_time ? `${endDate}T${event.end_time}:00` : null,
    location_place: event.place ?? null,
    location_city: formatCityName(event.city),
    location_department: event.department,
    price: event.price ? formatPrice(event.price) : null,
    audience: event.audience ?? null,
    url: event.url ?? null,
    ticketing_url: event.ticketing_url ?? null,
    status: "pending",
    createdby: { name: proposerName, email: "" },
  });

  if (error?.code === "23505") {
    return { ...base, result: "duplicate", message: "Déjà proposé (en attente, accepté ou refusé)." };
  }
  if (error) return { ...base, result: "error", message: error.message };
  return { ...base, result: "proposed" };
}

export async function proposeEvents(input: ProposeInput) {
  const proposerName = input.proposer_name ? `${input.proposer_name} (via MCP)` : "Agent MCP";
  const results: ProposalResult[] = [];
  // En série : deux éléments identiques du même lot doivent se voir.
  for (const event of input.events) results.push(await proposeEvent(event, proposerName));

  const count = (result: ProposalResult["result"]) =>
    results.filter((r) => r.result === result).length;
  return {
    proposed: count("proposed"),
    duplicates: count("duplicate"),
    errors: count("error"),
    results,
  };
}
