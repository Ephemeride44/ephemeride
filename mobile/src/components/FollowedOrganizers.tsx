import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar, Button, Notice, Txt } from "@/components/ui";
import { useFollowed } from "@/hooks/useFollowed";
import { fetchOrganizations } from "@/lib/api";

/** Organisateur·ices et leur bouton d'abonnement : les suivis seulement, ou tous. */
export function FollowedOrganizers({ onlyFollowed = false }: { onlyFollowed?: boolean }) {
  const { isFollowed, setFollowed } = useFollowed("organizations");
  const query = useQuery({ queryKey: ["organizations"], queryFn: fetchOrganizations });

  if (query.isError) return <Notice text="La liste n'a pas pu être chargée." onRetry={() => void query.refetch()} />;
  if (query.isPending) return <Notice loading text="Chargement…" />;

  const organizations = onlyFollowed ? query.data.filter(({ id }) => isFollowed(id)) : query.data;
  if (organizations.length === 0) {
    return (
      <Txt size={13} tone="muted">
        {onlyFollowed
          ? "Vous ne suivez aucun·e organisateur·ice pour le moment."
          : "Aucun·e organisateur·ice disponible pour le moment."}
      </Txt>
    );
  }

  return organizations.map((org) => {
    const followed = isFollowed(org.id);
    const place = [org.location_city, org.location_department].filter(Boolean).join(" · ");
    return (
      <View key={org.id} style={styles.row}>
        <Pressable accessibilityRole="link" style={styles.identity} onPress={() => router.push(`/organisateur/${org.id}`)}>
          <Avatar name={org.name} uri={org.logo_url} square />
          <View style={{ flex: 1 }}>
            <Txt weight="semibold" numberOfLines={2}>
              {org.name}
            </Txt>
            {place ? (
              <Txt size={13} tone="muted" numberOfLines={1}>
                {place}
              </Txt>
            ) : null}
          </View>
        </Pressable>
        <Button
          label={followed ? "Abonné·e" : "S'abonner"}
          icon={followed ? Check : undefined}
          variant={followed ? "outline" : "primary"}
          small
          onPress={() => setFollowed(org.id, !followed)}
        />
      </View>
    );
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
});
