import { ArrowRight, Bookmark, Ticket } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { IconButton, Tag } from "@/components/ui";
import { useCategories } from "@/hooks/useCategories";
import { useFollowed } from "@/hooks/useFollowed";
import { openLink } from "@/lib/links";
import { useSession } from "@/lib/session";
import { formatCity } from "@/lib/text";
import { radius, usePalette } from "@/lib/theme";
import type { AgendaEvent } from "@/lib/types";

// Éléments communs à la carte de la liste et à celle du calendrier.

/** "La Solid' — CLISSON (44)" */
export function placeLabel(event: AgendaEvent): string {
  const place = [event.location_place?.trim(), formatCity(event.location_city)].filter(Boolean).join(" — ");
  return [place, event.location_department && `(${event.location_department})`].filter(Boolean).join(" ");
}

export function StatusTags({ event }: { event: AgendaEvent }) {
  const palette = usePalette();
  return (
    <>
      {event.is_full && <Tag label="Complet" upper background="#DC2626" color="#FFFFFF" />}
      {event.is_cancelled && <Tag label="Annulé" upper background={palette.ink} color={palette.bg} />}
    </>
  );
}

/** Catégories et public visé. */
export function InfoTags({ event }: { event: AgendaEvent }) {
  const palette = usePalette();
  const categories = useCategories().filter((category) => event.category_ids?.includes(category.id));
  if (categories.length === 0 && !event.audience) return null;
  return (
    <View style={styles.tags}>
      {categories.map((category) => (
        <Tag key={category.id} label={category.name} background={`${palette.violet}40`} color={palette.ink} />
      ))}
      {event.audience && <Tag label={event.audience} upper />}
    </View>
  );
}

/** Bouton favori, réservé aux personnes connectées comme sur le site. */
export function BookmarkButton({ event }: { event: AgendaEvent }) {
  const palette = usePalette();
  const { user } = useSession();
  const { isFollowed, setFollowed } = useFollowed("bookmarks");
  if (!user) return null;
  const active = isFollowed(event.id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      accessibilityState={{ selected: active }}
      hitSlop={8}
      onPress={() => setFollowed(event.id, !active)}
      style={[styles.bookmark, active ? { backgroundColor: palette.peach, borderColor: palette.peach } : { borderColor: palette.line }]}
    >
      <Bookmark size={16} color={active ? palette.onBrand : palette.muted} fill={active ? palette.onBrand : "none"} />
    </Pressable>
  );
}

export function TicketButton({ event }: { event: AgendaEvent }) {
  if (!event.ticketing_url) return null;
  return <IconButton icon={Ticket} label="Ouvrir la billetterie" onPress={() => void openLink(event.ticketing_url!)} />;
}

export function OpenButton({ event }: { event: AgendaEvent }) {
  if (!event.url) return null;
  return <IconButton icon={ArrowRight} label="Ouvrir le site de l'événement" onPress={() => void openLink(event.url!)} />;
}

const styles = StyleSheet.create({
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  bookmark: { width: 34, height: 34, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: radius.md },
});
