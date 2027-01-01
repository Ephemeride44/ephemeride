import { Cookies } from "react-cookie";
import { supabase } from "@/integrations/supabase/client";

const COOKIE_NAME = "category_filter";
const ONE_YEAR = 365 * 24 * 60 * 60;

function readCookie(): string[] {
  // `doNotParse` : sinon une valeur comme « 2024 » deviendrait un nombre.
  const value = new Cookies().get<string | undefined>(COOKIE_NAME, { doNotParse: true });
  return value ? value.split(",") : [];
}

/**
 * Catégories mémorisées : celles du compte s'il est connecté, sinon celles du
 * cookie. Un compte qui n'a encore rien choisi reprend le cookie du navigateur.
 */
export async function loadCategoryFilter(userId?: string): Promise<string[]> {
  if (!userId) return readCookie();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("category_filter")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) console.error("[filtres] lecture du choix mémorisé :", error.message);
  return data?.category_filter ?? readCookie();
}

// Les écritures se suivent : plusieurs cases cochées vite arrivent dans l'ordre.
let lastSave: Promise<unknown> = Promise.resolve();

/** Mémorise le choix, dans la base pour un compte connecté, sinon en cookie. */
export function saveCategoryFilter(categories: string[], userId?: string): void {
  if (!userId) {
    new Cookies().set(COOKIE_NAME, categories.join(","), {
      path: "/",
      maxAge: ONE_YEAR,
      sameSite: "lax",
    });
    return;
  }
  lastSave = lastSave.then(async () => {
    const { error } = await supabase.from("user_preferences").upsert({
      user_id: userId,
      category_filter: categories,
      updated_at: new Date().toISOString(),
    });
    if (error) console.error("[filtres] enregistrement du choix :", error.message);
  });
}
