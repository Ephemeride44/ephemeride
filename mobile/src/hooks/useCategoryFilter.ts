import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { useToast } from "@/components/Toast";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/text";
import type { Category } from "@/lib/types";

const STORAGE_KEY = "ephemeride:category-filter";

async function readDevice(): Promise<string[]> {
  return (await AsyncStorage.getItem(STORAGE_KEY))?.split(",").filter(Boolean) ?? [];
}

/** Choix du compte, le même que sur le site. Un compte qui n'a rien choisi reprend celui du téléphone. */
async function load(userId?: string): Promise<string[]> {
  if (!userId) return readDevice();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("category_filter")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.category_filter ?? readDevice();
}

async function save(slugs: string[], userId?: string): Promise<void> {
  if (!userId) return AsyncStorage.setItem(STORAGE_KEY, slugs.join(","));
  const { error } = await supabase
    .from("user_preferences")
    .upsert({ user_id: userId, category_filter: slugs, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Catégories cochées dans les filtres, par id, et la fonction qui les change. Le
 * choix est mémorisé dans le compte, ou sur le téléphone sans compte. Comme sur
 * le site, il l'est par slug ; un slug inconnu (catégorie supprimée) est ignoré.
 */
export function useCategoryFilter(categories: Category[]): [string[], (ids: string[]) => void] {
  const { user, loading } = useSession();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const toast = useToast();
  const queryKey = ["account", userId ?? null, "category-filter"];

  const { data: slugs } = useQuery({ queryKey, enabled: !loading, queryFn: () => load(userId) });
  const selected = useMemo(
    () => categories.filter(({ name }) => slugs?.includes(slugify(name))).map(({ id }) => id),
    [categories, slugs],
  );

  const { mutate } = useMutation({
    // Cases cochées vite : les enregistrements se suivent dans l'ordre.
    scope: { id: "category-filter" },
    mutationFn: (next: string[]) => save(next, userId),
    onError: (error) => toast({ title: "Filtre non mémorisé", description: error.message, error: true }),
  });

  const select = (ids: string[]) => {
    const next = categories.filter(({ id }) => ids.includes(id)).map(({ name }) => slugify(name));
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, next);
    mutate(next);
  };

  return [selected, select];
}
