import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect } from "react";

import { fetchPrefs } from "@/hooks/useNotificationPrefs";
import { useSession } from "@/lib/session";

const doneKey = (userId: string) => `ephemeride:welcomed:${userId}`;

/**
 * Propose de régler ses alertes à la première connexion d'un compte qui ne l'a
 * jamais fait, sur le site ou dans l'app. Une seule fois.
 */
export function Onboarding() {
  const userId = useSession().user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const check = async () => {
      if (await AsyncStorage.getItem(doneKey(userId))) return;
      const prefs = await fetchPrefs(userId);
      if (cancelled) return;
      await AsyncStorage.setItem(doneKey(userId), "1");
      if (!prefs) router.push("/compte/bienvenue");
    };
    // Hors ligne, on réessaiera au prochain lancement.
    check().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return null;
}
