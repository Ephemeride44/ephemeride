import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import type { AppConfig } from "@/lib/config";

/** Client Supabase, disponible une fois la configuration chargée (cf. `app/_layout`). */
export let supabase: SupabaseClient;

export function initSupabase(config: AppConfig): void {
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  // Les minuteries sont gelées en arrière-plan : on relance le renouvellement de
  // la session au retour dans l'app.
  AppState.addEventListener("change", (state) => {
    if (state === "active") void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
