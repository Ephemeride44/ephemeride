import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export interface AppNotification {
  id: string;
  type: "bookmark" | "city" | "organization";
  title: string;
  body: string;
  event_id: string | null;
  organization_id: string | null;
  read_at: string | null;
  created_at: string;
}

const REFRESH_MS = 60_000;

/** Centre de notifications du compte : les 50 dernières. */
export function useNotifications() {
  const userId = useSession().user?.id;
  const queryClient = useQueryClient();
  const queryKey = ["account", userId, "notifications"];

  const query = useQuery({
    queryKey,
    enabled: !!userId,
    refetchInterval: REFRESH_MS,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, title, body, event_id, organization_id, read_at, created_at")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as AppNotification[];
    },
  });
  const notifications = query.data ?? [];

  const { mutate: markRead } = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", userId!)
        .in("id", ids);
      if (error) throw error;
    },
    onMutate: (ids) => {
      const now = new Date().toISOString();
      queryClient.setQueryData<AppNotification[]>(queryKey, (current) =>
        current?.map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    ...query,
    notifications,
    unread: notifications.filter((n) => !n.read_at).map((n) => n.id),
    markRead,
  };
}
