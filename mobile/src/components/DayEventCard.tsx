import { Clock, Euro, Image as ImageIcon, MapPin, Repeat, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { BookmarkButton, InfoTags, OpenButton, placeLabel, StatusTags, TicketButton } from "@/components/EventParts";
import { Poster } from "@/components/Poster";
import { Card, Txt } from "@/components/ui";
import { weekdayColor } from "@/lib/colors";
import { formatTimes, parseLocalDateTime } from "@/lib/dates";
import { openLink } from "@/lib/links";
import { describeRecurrence } from "@/lib/recurrence";
import { formatPrice } from "@/lib/text";
import { radius, usePalette } from "@/lib/theme";
import type { AgendaEvent } from "@/lib/types";

/** Carte compacte d'un événement, pour le détail d'un jour du calendrier. */
export function DayEventCard({ event }: { event: AgendaEvent }) {
  const palette = usePalette();
  const color = weekdayColor(parseLocalDateTime(event.start_at) ?? new Date());
  const times = formatTimes(event);
  const recurrence = describeRecurrence(event.recurrence);
  const place = placeLabel(event);

  return (
    <Card style={[styles.card, event.is_cancelled && { opacity: 0.62 }]}>
      {event.cover_url ? (
        <Poster uri={event.cover_url} style={[styles.media, { backgroundColor: color }]} />
      ) : (
        <View style={[styles.media, { backgroundColor: color }]}>
          <ImageIcon size={24} color={`${palette.onBrand}80`} />
        </View>
      )}
      <Pressable
        accessibilityRole={event.url ? "link" : undefined}
        disabled={!event.url}
        onPress={() => void openLink(event.url!)}
        style={styles.body}
      >
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1, gap: 4, alignItems: "flex-start" }}>
            <Txt weight="bold">{event.name}</Txt>
            <StatusTags event={event} />
          </View>
          <BookmarkButton event={event} />
        </View>
        {times ? <Detail icon={Clock} text={times} strong /> : null}
        {place ? <Detail icon={MapPin} text={place} /> : null}
        {event.price?.trim() ? <Detail icon={Euro} text={formatPrice(event.price)} /> : null}
        {recurrence && <Detail icon={Repeat} text={recurrence} />}
        <View style={styles.footer}>
          <View style={{ flex: 1 }}>
            <InfoTags event={event} />
          </View>
          <TicketButton event={event} />
          <OpenButton event={event} />
        </View>
      </Pressable>
    </Card>
  );
}

function Detail({ icon: Icon, text, strong }: { icon: LucideIcon; text: string; strong?: boolean }) {
  const palette = usePalette();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon size={14} color={strong ? palette.ink : palette.muted} />
      <Txt size={13} weight={strong ? "semibold" : "regular"} tone={strong ? "ink" : "muted"} style={{ flex: 1 }} numberOfLines={2}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", overflow: "hidden", borderRadius: radius.md },
  media: { width: 84, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, padding: 12, gap: 4 },
  footer: { flexDirection: "row", alignItems: "center", minHeight: 24 },
});
