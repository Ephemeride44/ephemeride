import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

import { useToast } from "@/components/Toast";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/** Ce qu'un compte suit : une table à deux colonnes, le compte et la valeur suivie. */
const SOURCES = {
  bookmarks: { table: "bookmarks", column: "event_id" },
  cities: { table: "city_subscriptions", column: "city" },
  organizations: { table: "organization_subscriptions", column: "organization_id" },
} as const;

/** Code Postgres d'un doublon : la valeur est déjà suivie. */
const DUPLICATE = "23505";

/**
 * Favoris, communes et organisateur·ices suivis. L'affichage change tout de
 * suite, et revient en arrière si l'enregistrement échoue. Sans compte, suivre
 * quelque chose ouvre la connexion.
 */
export function useFollowed(kind: keyof typeof SOURCES) {
  const { table, column } = SOURCES[kind];
  const userId = useSession().user?.id;
  const queryClient = useQueryClient();
  const toast = useToast();
  const queryKey = ["account", userId, kind];

  const { data: followed = [] } = useQuery({
    queryKey,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select(column).eq("user_id", userId!);
      if (error) throw error;
      return (data as unknown as Record<string, string>[]).map((row) => row[column]).sort();
    },
  });

  const { mutate } = useMutation({
    mutationFn: async ({ value, follow }: { value: string; follow: boolean }) => {
      const { error } = follow
        ? await supabase.from(table).insert({ user_id: userId, [column]: value })
        : await supabase.from(table).delete().eq("user_id", userId!).eq(column, value);
      if (error && error.code !== DUPLICATE) throw error;
    },
    onMutate: async ({ value, follow }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey);
      const others = (previous ?? []).filter((item) => item !== value);
      queryClient.setQueryData(queryKey, follow ? [...others, value].sort() : others);
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast({ title: "Modification non enregistrée", description: error.message, error: true });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
      if (kind === "bookmarks") void queryClient.invalidateQueries({ queryKey: ["account", userId, "bookmarked-events"] });
    },
  });

  return {
    followed,
    isFollowed: (value: string) => followed.includes(value),
    setFollowed: (value: string, follow: boolean) => {
      if (!userId) router.push("/connexion");
      else mutate({ value, follow });
    },
  };
}
