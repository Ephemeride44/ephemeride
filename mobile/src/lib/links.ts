import { openBrowserAsync } from "expo-web-browser";
import { Linking, Share } from "react-native";

import { SITE_URL } from "@/lib/config";

/** Ouvre un lien sans quitter l'app, ou dans l'app dédiée si ce n'est pas une page web. */
export async function openLink(url: string): Promise<void> {
  const target = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  try {
    if (/^https?:/i.test(target)) await openBrowserAsync(target);
    else if (/^(mailto|tel):/i.test(target)) await Linking.openURL(target);
  } catch {
    // Aucune app ne sait ouvrir ce lien : rien à faire de plus.
  }
}

export const openSitePage = (path: string) => openLink(`${SITE_URL}${path}`);

/** Partage l'adresse du site : la page s'ouvre aussi sans l'app. */
export const sharePage = (title: string, path: string) =>
  Share.share({ title, message: `${title}\n${SITE_URL}${path}` }).catch(() => undefined);
