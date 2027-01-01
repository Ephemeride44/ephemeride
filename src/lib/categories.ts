import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type Category = Pick<
  Database["public"]["Tables"]["categories"]["Row"],
  "id" | "name" | "position"
>;

/** Catégories d'événements, dans l'ordre choisi dans l'administration. */
export async function fetchCategories(supabase: SupabaseClient<Database>): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, position")
    .order("position")
    .order("name");
  if (error) throw error;
  return data;
}

/** Noms des catégories d'un événement, dans l'ordre de la liste. */
export function categoryNames(categories: Category[], ids?: string[] | null): string[] {
  return categories.filter((category) => ids?.includes(category.id)).map(({ name }) => name);
}
