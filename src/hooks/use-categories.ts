import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCategories, type Category } from "@/lib/categories";

export const CATEGORIES_QUERY_KEY = ["categories"];

/**
 * Liste des catégories, partagée par toute la page. `initialData` permet à une
 * page rendue côté serveur de la fournir dès le premier affichage.
 */
export function useCategories(initialData?: Category[]): Category[] {
  const { data } = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: () => fetchCategories(supabase),
    initialData,
    staleTime: 5 * 60 * 1000,
  });
  return data ?? [];
}
