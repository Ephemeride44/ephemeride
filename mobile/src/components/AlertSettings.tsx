import { Bookmark, MapPin, Megaphone } from "lucide-react-native";

import { FollowedCities } from "@/components/FollowedCities";
import { FollowedOrganizers } from "@/components/FollowedOrganizers";
import { ToggleRow } from "@/components/ui";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import { usePalette } from "@/lib/theme";

/** Choix des alertes, partagé par la page « Alertes » et l'accueil d'un nouveau compte. */
export function AlertSettings({ allOrganizers = false }: { allOrganizers?: boolean }) {
  const palette = usePalette();
  const { prefs, setPrefs } = useNotificationPrefs();
  return (
    <>
      <ToggleRow
        icon={Bookmark}
        color={palette.peach}
        title="Mes événements favoris"
        description="Changement d'horaire ou de lieu, annulation."
        value={prefs.notify_bookmarks}
        onChange={(notify_bookmarks) => setPrefs({ notify_bookmarks })}
      />
      <ToggleRow
        icon={MapPin}
        color={palette.violet}
        title="Flux par ville"
        description="Nouveaux événements dans les communes que vous suivez."
        value={prefs.notify_cities}
        onChange={(notify_cities) => setPrefs({ notify_cities })}
      >
        <FollowedCities />
      </ToggleRow>
      <ToggleRow
        icon={Megaphone}
        color={palette.green}
        title="Organisateur·ices suivis"
        description="Annonces des organisateur·ices auxquels vous êtes abonné·e."
        value={prefs.notify_organizations}
        onChange={(notify_organizations) => setPrefs({ notify_organizations })}
      >
        <FollowedOrganizers onlyFollowed={!allOrganizers} />
      </ToggleRow>
    </>
  );
}
