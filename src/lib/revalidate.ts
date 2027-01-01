import { supabase } from "@/integrations/supabase/client";

/**
 * Déclenche la revalidation ISR des pages publiques après une mutation admin.
 * À appeler côté client après un create/update/delete d'événement réussi.
 * Best-effort : les erreurs sont seulement loguées (le fallback temporel ISR
 * rattrape de toute façon). Renvoie `true` si les pages ont été invalidées :
 * un `router.refresh()` rechargera alors des données à jour.
 */
export async function triggerRevalidate(): Promise<boolean> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const response = await fetch("/api/revalidate", {
      method: "POST",
      headers: {
        ...(session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {}),
      },
    });
    return response.ok;
  } catch (error) {
    console.error("[revalidate] échec du déclenchement:", error);
    return false;
  }
}
