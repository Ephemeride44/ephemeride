import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/lib/supabase";

interface Session {
  user: User | null;
  /** Vrai tant que la session enregistrée n'a pas été relue. */
  loading: boolean;
}

const SessionContext = createContext<Session>({ user: null, loading: true });

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session>({ user: null, loading: true });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      setSession({ user: current?.user ?? null, loading: false });
      // Rien du compte précédent ne doit rester en mémoire.
      if (event === "SIGNED_OUT") queryClient.removeQueries({ queryKey: ["account"] });
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

/** Nom affiché d'un compte. */
export function displayName(user: User | null): string {
  const meta = user?.user_metadata ?? {};
  return (
    meta.full_name ||
    meta.name ||
    [meta.first_name, meta.last_name].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Mon compte"
  );
}

export const avatarUrl = (user: User | null): string | null => user?.user_metadata?.avatar_url ?? null;
