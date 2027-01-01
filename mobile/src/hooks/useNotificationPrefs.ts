import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/Toast";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export interface NotificationPrefs {
  notify_bookmarks: boolean;
  notify_cities: boolean;
  notify_organizations: boolean;
}

/** Sans ligne enregistrée, tout est activé. */
const DEFAULTS: NotificationPrefs = { notify_bookmarks: true, notify_cities: true, notify_organizations: true };

/** Préférences enregistrées d'un compte. Null s'il ne les a jamais réglées. */
export async function fetchPrefs(userId: string): Promise<NotificationPrefs | null> {
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("notify_bookmarks, notify_cities, notify_organizations")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function useNotificationPrefs() {
  const userId = useSession().user?.id;
  const queryClient = useQueryClient();
  const toast = useToast();
  const queryKey = ["account", userId, "prefs"];

  const { data } = useQuery({ queryKey, enabled: !!userId, queryFn: () => fetchPrefs(userId!) });
  const prefs = data ?? DEFAULTS;

  const { mutate } = useMutation({
    mutationFn: async (next: NotificationPrefs) => {
      const { error } = await supabase
        .from("notification_preferences")
        .upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (error, _next, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast({ title: "Modification non enregistrée", description: error.message, error: true });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return { prefs, setPrefs: (change: Partial<NotificationPrefs>) => mutate({ ...prefs, ...change }) };
}
