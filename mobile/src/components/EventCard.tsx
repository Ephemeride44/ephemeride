import { Link } from "expo-router";
import { ArrowRight, Clock, Euro, MapPin, Megaphone, Repeat, type LucideIcon } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BookmarkButton, InfoTags, OpenButton, placeLabel, StatusTags, TicketButton } from "@/components/EventParts";
import { Poster } from "@/components/Poster";
import { Button, Card, Txt } from "@/components/ui";
import { weekdayColor } from "@/lib/colors";
import { daysOfWeek, formatTimes, monthNamesShort, parseLocalDateTime } from "@/lib/dates";
import { openLink } from "@/lib/links";
import { describeRecurrence } from "@/lib/recurrence";
import { capitalize, formatPrice } from "@/lib/text";
import { radius, usePalette } from "@/lib/theme";
import type { AgendaEvent } from "@/lib/types";

interface EventCardProps {
  event: AgendaEvent;
  past?: boolean;
  /** Affiche la date. Inutile dans l'agenda, où la frise la porte déjà. */
  showDate?: boolean;
}

/** Carte d'un événement. La toucher ouvre le site de l'événement, comme sur le site. */
export const EventCard = memo(function EventCard({ event, past = false, showDate = false }: EventCardProps) {
  const start = parseLocalDateTime(event.start_at);
  const color = weekdayColor(start ?? new Date());
  const times = formatTimes(event);
  const date = showDate && start ? `${capitalize(daysOfWeek[start.getDay()])} ${start.getDate()} ${monthNamesShort[start.getMonth()]}` : "";
  const recurrence = describeRecurrence(event.recurrence);
  const place = placeLabel(event);
  const hasCover = Boolean(event.cover_url);

  const labels = (
    <>
      {date ? <Label text={date} color={color} /> : null}
      {times ? <Label text={times} color={color} icon={Clock} /> : null}
    </>
  );

  return (
    <Card style={{ overflow: "hidden" }}>
      {hasCover ? (
        <Poster uri={event.cover_url!} style={[styles.poster, { backgroundColor: color }, past && styles.past]}>
          <View style={styles.posterLabels}>{labels}</View>
        </Poster>
      ) : (
        <View style={[date || times ? styles.banner : styles.strip, { backgroundColor: color }, past && styles.past]}>{labels}</View>
      )}

      <Pressable
        accessibilityRole={event.url ? "link" : undefined}
        accessibilityHint={event.url ? "Ouvre le site de l'événement" : undefined}
        disabled={!event.url}
        onPress={() => void openLink(event.url!)}
        style={styles.body}
      >
        <View style={styles.title}>
          <View style={styles.titleText}>
            <Txt weight="bold" size={19} style={{ lineHeight: 25 }}>
              {event.name}
            </Txt>
            <StatusTags event={event} />
          </View>
          <BookmarkButton event={event} />
        </View>

        {place ? <Line icon={MapPin} text={place} strong /> : null}
        {event.organization && (
          <Link href={`/organisateur/${event.organization.id}`} asChild>
            <Pressable accessibilityRole="link" hitSlop={6}>
              <Line icon={Megaphone} text={event.organization.name} prefix="Organisé par" strong />
            </Pressable>
          </Link>
        )}
        {!past && event.price?.trim() ? <Line icon={Euro} text={formatPrice(event.price)} /> : null}
        {recurrence && <Line icon={Repeat} text={recurrence} />}
        <InfoTags event={event} />

        {(event.ticketing_url || event.url) && (
          <View style={styles.actions}>
            <TicketButton event={event} />
            {past ? (
              <OpenButton event={event} />
            ) : (
              event.url && <Button label="Découvrir l'événement" icon={ArrowRight} variant="outline" small onPress={() => void openLink(event.url!)} />
            )}
          </View>
        )}
      </Pressable>
    </Card>
  );
});

function Label({ text, color, icon: Icon }: { text: string; color: string; icon?: LucideIcon }) {
  const palette = usePalette();
  return (
    <View style={[styles.label, { backgroundColor: color }]}>
      {Icon && <Icon size={15} color={palette.onBrand} />}
      <Txt weight="semibold" size={14} tone="onBrand">
        {text}
      </Txt>
    </View>
  );
}

function Line({ icon: Icon, text, prefix, strong }: { icon: LucideIcon; text: string; prefix?: string; strong?: boolean }) {
  const palette = usePalette();
  return (
    <View style={styles.line}>
      <Icon size={16} color={strong ? palette.ink : palette.muted} style={{ marginTop: 2 }} />
      <Txt size={14} tone={strong ? "ink" : "muted"} style={{ flex: 1 }}>
        {prefix && (
          <Txt size={11} tone="muted" upper>
            {prefix}{" "}
          </Txt>
        )}
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { height: 224 },
  posterLabels: { position: "absolute", top: 8, left: 8, gap: 6, alignItems: "flex-start" },
  banner: { alignItems: "center", justifyContent: "center", paddingVertical: 12 },
  strip: { height: 6 },
  past: { opacity: 0.6 },
  label: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: radius.tag, paddingHorizontal: 10, paddingVertical: 5 },
  body: { padding: 18, gap: 10 },
  title: { flexDirection: "row", gap: 10 },
  titleText: { flex: 1, gap: 6, alignItems: "flex-start" },
  line: { flexDirection: "row", gap: 8 },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4, marginTop: 4 },
});
