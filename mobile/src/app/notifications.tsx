import { router } from "expo-router";
import { Bookmark, CheckCheck, MapPin, Megaphone } from "lucide-react-native";
import { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { Chips } from "@/components/Chips";
import { Screen } from "@/components/Screen";
import { Card, IconButton, Notice, Txt } from "@/components/ui";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { relativeTime } from "@/lib/dates";
import { usePalette } from "@/lib/theme";

const FILTERS = [
  { value: "all", label: "Tout" },
  { value: "bookmark", label: "Favoris" },
  { value: "city", label: "Villes" },
  { value: "organization", label: "Organisateur·ices" },
] as const;

const DAY_MS = 86_400_000;

/** Regroupe les notifications par ancienneté. Les groupes vides sont omis. */
function groups(notifications: AppNotification[]) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const age = (n: AppNotification) => {
    const time = new Date(n.created_at).getTime();
    return time >= midnight ? 0 : time >= midnight - 6 * DAY_MS ? 1 : 2;
  };
  return ["Aujourd'hui", "Cette semaine", "Plus ancien"]
    .map((label, index) => ({ label, items: notifications.filter((n) => age(n) === index) }))
    .filter(({ items }) => items.length > 0);
}

export default function NotificationsScreen() {
  const { notifications, unread, markRead, isPending, isError, isRefetching, refetch } = useNotifications();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const visible = filter === "all" ? notifications : notifications.filter((n) => n.type === filter);

  return (
    <Screen
      title="Notifications"
      action={unread.length > 0 && <IconButton icon={CheckCheck} label="Tout marquer comme lu" onPress={() => markRead(unread)} />}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Chips label="Filtrer" options={[...FILTERS]} selected={[filter]} onToggle={setFilter} />
      {isError ? (
        <Notice text="Vos notifications n'ont pas pu être chargées." onRetry={() => void refetch()} />
      ) : isPending ? (
        <Notice loading text="Chargement…" />
      ) : visible.length === 0 ? (
        <Notice text="Aucune notification pour le moment." />
      ) : (
        groups(visible).map(({ label, items }) => (
          <View key={label} style={{ gap: 8 }}>
            <Txt size={12} weight="semibold" tone="muted" upper>
              {label}
            </Txt>
            {items.map((item) => (
              <Item key={item.id} item={item} onOpen={() => !item.read_at && markRead([item.id])} />
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}

function Item({ item, onOpen }: { item: AppNotification; onOpen: () => void }) {
  const palette = usePalette();
  const { icon: Icon, color } = {
    bookmark: { icon: Bookmark, color: palette.peach },
    city: { icon: MapPin, color: palette.violet },
    organization: { icon: Megaphone, color: palette.green },
  }[item.type];

  const open = () => {
    onOpen();
    if (item.type === "organization" && item.organization_id) router.push(`/organisateur/${item.organization_id}`);
    else if (item.event_id) router.push(`/evenement/${item.event_id}`);
  };

  return (
    <Pressable accessibilityRole="button" accessibilityHint={item.read_at ? undefined : "Non lue"} onPress={open}>
      <Card style={styles.item}>
        <Icon size={18} color={color} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt weight={item.read_at ? "regular" : "bold"}>{item.title}</Txt>
          <Txt size={13} tone="muted">
            {item.body}
          </Txt>
          <Txt size={12} tone="muted">
            {relativeTime(item.created_at)}
          </Txt>
        </View>
        {!item.read_at && <View style={[styles.dot, { backgroundColor: palette.peach }]} />}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", gap: 12, padding: 14 },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
});
