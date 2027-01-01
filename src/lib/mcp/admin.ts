import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { AdminAccess } from "@/lib/mcp/auth";
import { importCover, importCovers } from "@/lib/mcp/covers";
import { strictInput } from "@/lib/mcp/input";
import {
  coverImage,
  availableDepartment,
  categoryList,
  eventListSchema,
  httpUrl,
  insertEvent,
  resolveCategories,
  shortText,
  todayInParis,
  withCategoryNames,
  type EventResult,
} from "@/lib/mcp/events";
import { eventSlug, formatCityName, formatPrice, slugify } from "@/lib/utils";

type EventRow = Database["public"]["Tables"]["events"]["Row"];
type EventUpdate = Database["public"]["Tables"]["events"]["Update"];
type PublishedEvent = Pick<
  EventRow,
  "id" | "name" | "start_at" | "location_city" | "location_department" | "recurrence_id"
>;

const PUBLISHED_COLUMNS =
  "id, name, start_at, location_city, location_department, recurrence_id" as const;
const MAX_PENDING = 100;

const dateTime = z.iso
  .datetime({ local: true, offset: false, error: "Format attendu : AAAA-MM-JJTHH:MM" })
  .refine((value) => !value.endsWith("Z"), "Heure de Paris attendue, sans fuseau");

export const createEventsSchema = strictInput({
  events: eventListSchema,
  organization_id: z
    .uuid()
    .optional()
    .describe(
      "Organisation de rattachement, voir list_organizations. Obligatoire pour un compte qui en administre plusieurs sans être super admin.",
    ),
});

export const listPendingSchema = strictInput({
  organization_id: z.uuid().optional().describe("Limiter à une organisation"),
});

export const reviewEventsSchema = strictInput({
  event_ids: z.array(z.uuid()).min(1).max(MAX_PENDING).describe("Ids donnés par list_pending_events"),
  decision: z.enum(["accept", "reject"]),
});

export const updateEventSchema = strictInput({
  event_id: z.uuid(),
  changes: strictInput({
    name: shortText,
    start_at: dateTime.describe("Début à Paris, AAAA-MM-JJTHH:MM"),
    end_at: dateTime.nullable().describe("Fin à Paris, AAAA-MM-JJTHH:MM"),
    place: shortText.nullable(),
    city: shortText,
    department: availableDepartment,
    price: shortText.nullable(),
    audience: shortText.nullable(),
    categories: categoryList.describe(
      "Remplace toutes les catégories de l'événement. Noms donnés par list_categories ; une liste vide les retire.",
    ),
    url: httpUrl.nullable(),
    ticketing_url: httpUrl.nullable(),
    cover_image: coverImage.nullable(),
    is_full: z.boolean().describe("Complet"),
    is_cancelled: z.boolean().describe("Annulé, mais toujours affiché"),
  })
    .partial()
    .refine((changes) => Object.keys(changes).length > 0, "Aucun changement demandé")
    .describe("Seuls les champs fournis changent ; null vide un champ facultatif."),
});

/** Ids d'organisations visibles, ou `null` pour un super admin sans filtre. */
function organizationScope(access: AdminAccess, organizationId?: string): string[] | null {
  if (organizationId) {
    if (!access.organizations.some((org) => org.id === organizationId)) {
      throw new Error("Ce compte n'administre pas cette organisation.");
    }
    return [organizationId];
  }
  return access.isSuperAdmin ? null : access.organizations.map((org) => org.id);
}

function revalidateEvents(events: PublishedEvent[]) {
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  for (const event of events) revalidatePath(`/evenement/${eventSlug(event)}`);
  for (const code of new Set(events.map((event) => event.location_department))) {
    if (code) revalidatePath(`/departement/${code}`);
  }
}

/**
 * Alerte les abonnés comme le dashboard. Une seule alerte par série, ou par
 * groupe de même nom et même commune : sa prochaine date.
 */
async function notifySubscribers(access: AdminAccess, events: PublishedEvent[]) {
  const today = todayInParis();
  const nextByGroup = new Map<string, PublishedEvent>();
  for (const event of events) {
    if (!event.start_at || event.start_at < today) continue;
    const key = event.recurrence_id ?? `${slugify(event.name)}|${slugify(event.location_city)}`;
    const current = nextByGroup.get(key);
    if (!current || event.start_at < current.start_at!) nextByGroup.set(key, event);
  }

  const outcomes = await Promise.all(
    [...nextByGroup.values()].map(async (event) => {
      const { data, error } = await access.supabase.functions.invoke("notify-new-event", {
        body: { eventId: event.id },
      });
      return error ? null : ((data as { notified?: number } | null)?.notified ?? 0);
    }),
  );
  return {
    subscribers_notified: outcomes.reduce<number>((sum, n) => sum + (n ?? 0), 0),
    notification_failures: outcomes.filter((n) => n === null).length,
  };
}

export function listOrganizations(access: AdminAccess) {
  return { is_super_admin: access.isSuperAdmin, organizations: access.organizations };
}

export async function listPendingEvents(
  access: AdminAccess,
  input: z.infer<typeof listPendingSchema>,
) {
  const scope = organizationScope(access, input.organization_id);
  let query = access.supabase
    .from("events")
    .select(
      "id, name, start_at, end_at, location_place, location_city, location_department, price, audience, category_ids, url, ticketing_url, cover_url, organization_id, recurrence_id, createdby",
      { count: "exact" },
    )
    .eq("status", "pending");
  if (scope) query = query.in("organization_id", scope);

  const { data, error, count } = await query.order("start_at").limit(MAX_PENDING);
  if (error) throw new Error(`Lecture des propositions impossible : ${error.message}`);
  return {
    total: count ?? data.length,
    events: await withCategoryNames(access.supabase, data),
  };
}

export async function createEvents(
  access: AdminAccess,
  input: z.infer<typeof createEventsSchema>,
) {
  let organizationId = input.organization_id ?? null;
  if (organizationId) {
    organizationScope(access, organizationId);
  } else if (!access.isSuperAdmin) {
    if (access.organizations.length > 1) {
      throw new Error("Préciser organization_id : ce compte administre plusieurs organisations.");
    }
    organizationId = access.organizations[0].id;
  }

  const categoryIds = await resolveCategories(
    access.supabase,
    input.events.flatMap((event) => event.categories ?? []),
  );
  const covers = await importCovers(
    access.supabase,
    input.events.map((event) => event.cover_image),
  );
  const results: EventResult[] = [];
  const published: PublishedEvent[] = [];
  // En série : deux éléments identiques du même lot doivent se voir.
  for (const event of input.events) {
    const result = await insertEvent(
      access.supabase,
      event,
      { status: "accepted", organization_id: organizationId },
      categoryIds,
      covers.get(event.cover_image ?? ""),
    );
    results.push(result);
    if (result.result === "published" && result.id) {
      published.push({
        id: result.id,
        name: result.name,
        start_at: result.start_at,
        location_city: formatCityName(event.city),
        location_department: event.department,
        recurrence_id: null,
      });
    }
  }

  if (published.length === 0) return { published: 0, results };
  revalidateEvents(published);
  return {
    published: published.length,
    ...(await notifySubscribers(access, published)),
    results,
  };
}

export async function reviewEvents(
  access: AdminAccess,
  input: z.infer<typeof reviewEventsSchema>,
) {
  const scope = organizationScope(access);
  let query = access.supabase
    .from("events")
    .update({
      status: input.decision === "accept" ? "accepted" : "rejected",
      updated_at: new Date().toISOString(),
    })
    .in("id", input.event_ids)
    .eq("status", "pending");
  if (scope) query = query.in("organization_id", scope);

  // RLS ignore sans erreur les lignes interdites : on relit ce qui a changé.
  const { data, error } = await query.select(PUBLISHED_COLUMNS);
  if (error) throw new Error(`Modération impossible : ${error.message}`);

  const done = new Set(data.map((event) => event.id));
  const summary = {
    decision: input.decision,
    updated: data.map(({ id, name, start_at }) => ({ id, name, start_at })),
    // Inconnu, déjà traité, ou hors des droits du compte.
    not_updated: input.event_ids.filter((id) => !done.has(id)),
  };
  if (input.decision === "reject" || data.length === 0) return summary;

  revalidateEvents(data);
  return { ...summary, ...(await notifySubscribers(access, data)) };
}

export async function updateEvent(
  access: AdminAccess,
  input: z.infer<typeof updateEventSchema>,
) {
  const {
    place,
    city,
    department: code,
    price,
    categories,
    cover_image: cover,
    ...sameName
  } = input.changes;
  const update: EventUpdate = { ...sameName, updated_at: new Date().toISOString() };
  if (place !== undefined) update.location_place = place;
  if (city !== undefined) update.location_city = formatCityName(city);
  if (code !== undefined) update.location_department = code;
  if (price !== undefined) update.price = price === null ? null : formatPrice(price);

  if (categories !== undefined) {
    const ids = await resolveCategories(access.supabase, categories);
    update.category_ids = categories.map((name) => ids.get(name)!);
  }

  if (cover !== undefined) {
    update.cover_url = cover === null ? null : await importCover(access.supabase, cover);
  }

  const scope = organizationScope(access);
  let query = access.supabase.from("events").update(update).eq("id", input.event_id);
  if (scope) query = query.in("organization_id", scope);

  const { data, error } = await query.select(`${PUBLISHED_COLUMNS}, end_at, status, cover_url`);
  if (error) throw new Error(`Modification impossible : ${error.message}`);
  if (data.length === 0) throw new Error("Événement introuvable, ou hors des droits du compte.");

  if (data[0].status === "accepted") revalidateEvents(data);
  return { updated: data[0] };
}
