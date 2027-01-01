import { addMonths, toISODate, today } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { AgendaEvent, Category, Organization, OrganizationDetails } from "@/lib/types";

const EVENT_SELECT =
  "*, recurrence:recurrence_id(interval, weekdays), organization:organization_id(id, name, location_city, location_department, logo_url)";

/** Événements publiés, du plus proche au plus lointain. */
const publishedEvents = () => supabase.from("events").select(EVENT_SELECT).eq("status", "accepted");

export async function fetchUpcomingEvents(organizationId?: string): Promise<AgendaEvent[]> {
  let query = publishedEvents().gte("start_at", today());
  if (organizationId) query = query.eq("organization_id", organizationId);
  const { data, error } = await query.order("start_at");
  if (error) throw error;
  return data as unknown as AgendaEvent[];
}

export async function fetchPastEvents(): Promise<AgendaEvent[]> {
  const { data, error } = await publishedEvents()
    .lt("start_at", today())
    .order("start_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as unknown as AgendaEvent[];
}

export async function fetchMonthEvents(month: Date, organizationId?: string): Promise<AgendaEvent[]> {
  let query = publishedEvents().gte("start_at", toISODate(month)).lt("start_at", toISODate(addMonths(month, 1)));
  if (organizationId) query = query.eq("organization_id", organizationId);
  const { data, error } = await query.order("start_at");
  if (error) throw error;
  return data as unknown as AgendaEvent[];
}

export async function fetchEvent(id: string): Promise<AgendaEvent | null> {
  const { data, error } = await publishedEvents().eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as AgendaEvent | null;
}

export async function fetchLastUpdate(): Promise<string | null> {
  const { data, error } = await supabase
    .from("events")
    .select("updated_at")
    .eq("status", "accepted")
    .order("updated_at", { ascending: false, nullsFirst: false })
    .limit(1);
  if (error) throw error;
  return data[0]?.updated_at ?? null;
}

/** Catégories, dans l'ordre choisi en administration. */
export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from("categories").select("id, name").order("position").order("name");
  if (error) throw error;
  return data;
}

export async function fetchOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, location_city, location_department, logo_url")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  return data;
}

export async function fetchOrganization(id: string): Promise<(OrganizationDetails & { subscribers: number }) | null> {
  const [organization, subscribers] = await Promise.all([
    supabase
      .from("organizations")
      .select("id, name, description, website_url, location_city, location_department, logo_url")
      .eq("id", id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase.rpc("count_organization_subscribers", { p_org_id: id }),
  ]);
  if (organization.error) throw organization.error;
  return organization.data && { ...organization.data, subscribers: (subscribers.data as number | null) ?? 0 };
}

/** Page de soutien Tipeee, si elle est activée en administration. */
export async function fetchTipeeeUrl(): Promise<string | null> {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", "tipeee").maybeSingle();
  if (error) throw error;
  const value = data?.value as { enabled?: boolean; url?: string } | undefined;
  return value?.enabled && value.url ? value.url : null;
}

export async function fetchBookmarkedEvents(userId: string): Promise<AgendaEvent[]> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select(`event:event_id(${EVENT_SELECT})`)
    .eq("user_id", userId);
  if (error) throw error;
  return (data as unknown as { event: AgendaEvent | null }[]).flatMap(({ event }) => (event ? [event] : []));
}
