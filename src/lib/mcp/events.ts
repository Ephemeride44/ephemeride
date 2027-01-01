import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { categoryNames, fetchCategories } from "@/lib/categories";
import { createServerSupabase } from "@/lib/supabase/server";
import { AVAILABLE_DEPARTMENTS, DEPARTMENTS } from "@/lib/departments";
import { strictInput } from "@/lib/mcp/input";
import { MAX_COVERS_PER_CALL, importCovers, type CoverResult } from "@/lib/mcp/covers";
import { eventSlug, formatCityName, formatPrice, slugify } from "@/lib/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ephemeride.link";
export const MAX_EVENTS_PER_CALL = 30;
const MAX_SEARCH_RESULTS = 100;

const departmentCodes = new Set(DEPARTMENTS.map((d) => d.code));
const availableCodes = AVAILABLE_DEPARTMENTS.map((d) => d.code);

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

export const httpUrl = z
  .url({ protocol: /^https?$/, error: "URL http(s) attendue" })
  .max(2000);

export const department = z
  .string()
  .refine((code) => departmentCodes.has(code), "Code de département inconnu");

/** Département saisi pour un événement : limité à ceux que propose l'instance. */
export const availableDepartment = department.refine(
  (code) => availableCodes.includes(code),
  `Département non couvert par cet agenda. Codes acceptés : ${availableCodes.join(", ")}`,
);

export const coverImage = httpUrl.describe(
  "Affiche : lien direct vers l'image (pas vers la page), copiée sur le site, ou cover_image donné par create_cover_upload.",
);

export const shortText = z.string().trim().min(1).max(200);

export const categoryList = z
  .array(shortText)
  .max(20)
  .describe("Une ou plusieurs catégories, par leur nom exact donné par list_categories.");

export const searchEventsSchema = strictInput({
  from: isoDate.optional().describe("Premier jour inclus, AAAA-MM-JJ. Par défaut : aujourd'hui."),
  to: isoDate.optional().describe("Dernier jour inclus, AAAA-MM-JJ."),
  city: shortText.optional().describe("Commune, ex : Clisson"),
  department: department.optional().describe("Code du département, ex : 44"),
  query: shortText.optional().describe("Texte recherché dans le nom de l'événement"),
});

export const eventInputSchema = strictInput({
  name: shortText.describe("Nom de l'événement, ex : Don du sang"),
  date: isoDate.describe("Jour de l'événement, AAAA-MM-JJ"),
  start_time: time.describe("Heure de début à Paris, HH:MM"),
  end_time: time
    .optional()
    .describe("Heure de fin à Paris, HH:MM. Si elle précède l'heure de début, la fin est le lendemain."),
  place: shortText.optional().describe("Nom du lieu, ex : Espace Bellevue"),
  city: shortText.describe("Commune, ex : Gétigné"),
  department: availableDepartment.describe("Code du département, ex : 44"),
  price: shortText.optional().describe("Ex : gratuit, 5-8€, prix libre"),
  audience: shortText.optional().describe("Public visé, ex : tout public"),
  categories: categoryList.optional(),
  url: httpUrl.optional().describe("Page source de l'événement, la plus précise possible"),
  ticketing_url: httpUrl.optional().describe("Lien de billetterie"),
  cover_image: coverImage.optional(),
  force: z
    .boolean()
    .optional()
    .describe("Proposer même si un événement semblable existe. À n'utiliser qu'après vérification."),
});

export const eventListSchema = z
  .array(eventInputSchema)
  .min(1)
  .max(MAX_EVENTS_PER_CALL)
  .refine(
    (events) =>
      new Set(events.flatMap((event) => event.cover_image ?? [])).size <= MAX_COVERS_PER_CALL,
    `${MAX_COVERS_PER_CALL} affiches différentes au plus par appel`,
  )
  .describe("Un élément par date : une collecte sur deux jours donne deux éléments.");

export const proposeEventsSchema = strictInput({
  events: eventListSchema,
  proposer_name: shortText.optional().describe("Nom affiché aux modérateurs"),
});

type SearchInput = z.infer<typeof searchEventsSchema>;
export type EventInput = z.infer<typeof eventInputSchema>;
type ProposeInput = z.infer<typeof proposeEventsSchema>;

export type EventResult = {
  id?: string;
  name: string;
  start_at: string;
  result: "proposed" | "published" | "duplicate" | "error";
  message?: string;
};

/** Jour courant à Paris : le serveur tourne en UTC. */
export function todayInParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

function nextDay(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

export async function listCategories() {
  const categories = await fetchCategories(createServerSupabase());
  return { categories: categories.map(({ name }) => name) };
}

/** Ids des catégories nommées. Refuse un nom inconnu en listant ceux acceptés. */
export async function resolveCategories(
  supabase: SupabaseClient<Database>,
  names: string[],
): Promise<Map<string, string>> {
  if (names.length === 0) return new Map();
  const categories = await fetchCategories(supabase);
  const idBySlug = new Map(categories.map(({ id, name }) => [slugify(name), id]));
  const unknown = [...new Set(names.filter((name) => !idBySlug.has(slugify(name))))];
  if (unknown.length > 0) {
    throw new Error(
      `Catégorie inconnue : ${unknown.join(", ")}. Catégories acceptées : ${categories.map(({ name }) => name).join(", ")}. Rien n'a été enregistré.`,
    );
  }
  return new Map(names.map((name) => [name, idBySlug.get(slugify(name))!]));
}

/** Remplace les ids de catégories des événements par leurs noms. */
export async function withCategoryNames<T extends { category_ids: string[] }>(
  supabase: SupabaseClient<Database>,
  events: T[],
) {
  const categories = await fetchCategories(supabase);
  return events.map(({ category_ids, ...event }) => ({
    ...event,
    categories: categoryNames(categories, category_ids),
  }));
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
function stableEventId(event: EventInput, startAt: string): string {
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
      "id, name, start_at, end_at, location_place, location_city, location_department, price, audience, category_ids, url, cover_url, is_full, is_cancelled",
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
    events: (await withCategoryNames(supabase, data)).map((event) => ({
      ...event,
      page: `${SITE_URL}/evenement/${eventSlug(event)}`,
    })),
    truncated: data.length === MAX_SEARCH_RESULTS,
  };
}

/** Événement déjà publié au même horaire, dans la même commune et au même lieu, nom ou lien. */
async function findPublishedDuplicate(
  supabase: SupabaseClient<Database>,
  event: EventInput,
  startAt: string,
) {
  const { data, error } = await supabase
    .from("events")
    .select("name, location_place, location_city, url")
    .eq("status", "accepted")
    .eq("start_at", startAt);
  if (error) throw new Error(error.message);

  return data.find(
    (other) =>
      slugify(other.location_city) === slugify(event.city) &&
      (slugify(other.name) === slugify(event.name) ||
        (!!event.place && slugify(other.location_place) === slugify(event.place)) ||
        (!!event.url && other.url === event.url)),
  );
}

/**
 * Insère un événement après contrôle de la date et des doublons. Le client
 * fourni porte les droits : anonyme pour une proposition, compte pour un admin.
 */
export async function insertEvent(
  supabase: SupabaseClient<Database>,
  event: EventInput,
  extra: Pick<
    Database["public"]["Tables"]["events"]["Insert"],
    "createdby" | "organization_id"
  > & { status: "pending" | "accepted" },
  categoryIds: Map<string, string>,
  cover?: CoverResult,
): Promise<EventResult> {
  const startAt = `${event.date}T${event.start_time}:00`;
  const base = { name: event.name, start_at: startAt };

  if (event.date < todayInParis()) {
    return { ...base, result: "error", message: "La date est passée." };
  }

  if (!event.force) {
    try {
      const same = await findPublishedDuplicate(supabase, event, startAt);
      if (same) {
        return { ...base, result: "duplicate", message: `Déjà dans l'agenda : « ${same.name} ».` };
      }
    } catch (error) {
      return { ...base, result: "error", message: (error as Error).message };
    }
  }

  const endDate =
    event.end_time && event.end_time < event.start_time ? nextDay(event.date) : event.date;
  const id = event.force ? randomUUID() : stableEventId(event, startAt);

  // Pas de `.select()` : une proposition en attente n'est pas relue en anonyme.
  const { error } = await supabase.from("events").insert({
    id,
    name: event.name,
    start_at: startAt,
    end_at: event.end_time ? `${endDate}T${event.end_time}:00` : null,
    location_place: event.place ?? null,
    location_city: formatCityName(event.city),
    location_department: event.department,
    price: event.price ? formatPrice(event.price) : null,
    audience: event.audience ?? null,
    category_ids: event.categories?.map((name) => categoryIds.get(name)!),
    url: event.url ?? null,
    ticketing_url: event.ticketing_url ?? null,
    cover_url: cover && "url" in cover ? cover.url : null,
    ...extra,
  });

  if (error?.code === "23505") {
    return {
      ...base,
      id,
      result: "duplicate",
      message: "Déjà proposé (en attente, accepté ou refusé).",
    };
  }
  if (error) return { ...base, result: "error", message: error.message };
  return {
    ...base,
    id,
    result: extra.status === "accepted" ? "published" : "proposed",
    // L'événement compte plus que son affiche : on le garde et on le signale.
    ...(cover && "error" in cover ? { message: cover.error } : {}),
  };
}

export async function proposeEvents(input: ProposeInput) {
  const proposerName = input.proposer_name ? `${input.proposer_name} (via MCP)` : "Agent MCP";
  const supabase = createServerSupabase();
  const categoryIds = await resolveCategories(
    supabase,
    input.events.flatMap((event) => event.categories ?? []),
  );
  const covers = await importCovers(supabase, input.events.map((event) => event.cover_image));
  const results: EventResult[] = [];
  // En série : deux éléments identiques du même lot doivent se voir.
  for (const event of input.events) {
    const { id: _id, ...result } = await insertEvent(
      supabase,
      event,
      { status: "pending", createdby: { name: proposerName, email: "" } },
      categoryIds,
      covers.get(event.cover_image ?? ""),
    );
    results.push(result);
  }

  const count = (result: EventResult["result"]) =>
    results.filter((r) => r.result === result).length;
  return {
    proposed: count("proposed"),
    duplicates: count("duplicate"),
    errors: count("error"),
    results,
  };
}
