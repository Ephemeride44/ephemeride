import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Share2 } from "lucide-react-native";

import { EventCard } from "@/components/EventCard";
import { Screen } from "@/components/Screen";
import { IconButton, Notice } from "@/components/ui";
import { fetchEvent } from "@/lib/api";
import { today } from "@/lib/dates";
import { sharePage } from "@/lib/links";
import { idFromSlug } from "@/lib/text";

export default function EventScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const id = idFromSlug(slug);
  const query = useQuery({ queryKey: ["events", "one", id], enabled: !!id, queryFn: () => fetchEvent(id!) });
  const event = query.data;

  return (
    <Screen
      title="Événement"
      action={event && <IconButton icon={Share2} label="Partager" onPress={() => void sharePage(event.name, `/evenement/${slug}`)} />}
    >
      {event ? (
        <EventCard event={event} showDate past={(event.start_at ?? "") < today()} />
      ) : query.isError ? (
        <Notice text="L'événement n'a pas pu être chargé." onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <Notice loading text="Chargement…" />
      ) : (
        <Notice text="Cet événement n'est plus dans l'agenda." />
      )}
    </Screen>
  );
}
