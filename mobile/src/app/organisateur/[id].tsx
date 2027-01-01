import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Bell, Check, Globe, MapPin, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Calendar } from "@/components/Calendar";
import { EventCard } from "@/components/EventCard";
import { Screen } from "@/components/Screen";
import { Avatar, Button, Card, IconButton, Notice, Txt } from "@/components/ui";
import { ViewToggle, type AgendaView } from "@/components/ViewToggle";
import { useFollowed } from "@/hooks/useFollowed";
import { fetchOrganization, fetchUpcomingEvents } from "@/lib/api";
import { NO_FILTERS } from "@/lib/filters";
import { openLink, sharePage } from "@/lib/links";
import { radius, usePalette } from "@/lib/theme";

export default function OrganizerScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<AgendaView>("list");
  const { isFollowed, setFollowed } = useFollowed("organizations");
  const organization = useQuery({ queryKey: ["organization", id], queryFn: () => fetchOrganization(id) });
  const events = useQuery({ queryKey: ["events", "organization", id], queryFn: () => fetchUpcomingEvents(id) });

  const org = organization.data;
  if (!org) {
    return (
      <Screen title="Organisateur·ice">
        {organization.isError ? (
          <Notice text="La page n'a pas pu être chargée." onRetry={() => void organization.refetch()} />
        ) : organization.isPending ? (
          <Notice loading text="Chargement…" />
        ) : (
          <Notice text="Organisateur·ice introuvable." />
        )}
      </Screen>
    );
  }

  const followed = isFollowed(id);
  const place = [org.location_city, org.location_department && `(${org.location_department})`].filter(Boolean).join(" ");

  return (
    <Screen
      title={org.name}
      action={<IconButton icon={Share2} label="Partager" onPress={() => void sharePage(org.name, `/organisateur/${id}`)} />}
    >
      <Card style={{ overflow: "hidden" }}>
        <View style={[styles.cover, { backgroundImage: `linear-gradient(135deg, ${palette.peach}B3, ${palette.violet}B3)` }]} />
        <View style={styles.body}>
          <View style={[styles.logo, { backgroundColor: palette.surface }]}>
            <Avatar name={org.name} uri={org.logo_url} size={76} square />
          </View>
          <Txt weight="bold" size={22}>
            {org.name}
          </Txt>
          {place ? (
            <View style={styles.line}>
              <MapPin size={16} color={palette.muted} />
              <Txt tone="muted">{place}</Txt>
            </View>
          ) : null}
          {org.description && <Txt tone="muted">{org.description}</Txt>}
          <View style={{ flexDirection: "row", gap: 28 }}>
            <Counter value={events.data?.length ?? 0} word="événement" />
            <Counter value={org.subscribers} word="abonné" />
          </View>
          {org.website_url && (
            <Pressable accessibilityRole="link" hitSlop={6} style={styles.line} onPress={() => void openLink(org.website_url!)}>
              <Globe size={16} color={palette.muted} />
              <Txt style={{ flex: 1, textDecorationLine: "underline" }} numberOfLines={1}>
                {org.website_url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </Txt>
            </Pressable>
          )}
          <Button
            label={followed ? "Abonné·e" : "S'abonner"}
            icon={followed ? Check : Bell}
            variant={followed ? "outline" : "primary"}
            onPress={() => setFollowed(id, !followed)}
          />
        </View>
      </Card>

      {events.isError ? (
        <Notice text="Les événements n'ont pas pu être chargés." onRetry={() => void events.refetch()} />
      ) : events.isPending ? (
        <Notice loading text="Chargement des événements…" />
      ) : events.data.length === 0 ? (
        <Notice text="Aucun événement à venir pour cet·te organisateur·ice." />
      ) : (
        <>
          <ViewToggle value={view} onChange={setView} />
          {view === "calendar" ? (
            <Calendar filters={NO_FILTERS} organizationId={id} />
          ) : (
            events.data.map((event) => <EventCard key={event.id} event={event} showDate />)
          )}
        </>
      )}
    </Screen>
  );
}

const Counter = ({ value, word }: { value: number; word: string }) => (
  <View>
    <Txt weight="bold" size={20}>
      {value}
    </Txt>
    <Txt size={12} tone="muted">
      {word}
      {value > 1 ? "s" : ""}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  cover: { height: 88 },
  body: { padding: 18, paddingTop: 0, gap: 12 },
  logo: { alignSelf: "flex-start", marginTop: -42, padding: 4, borderRadius: radius.md + 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
});
