import { useQuery } from "@tanstack/react-query";

import { EventCard } from "@/components/EventCard";
import { Screen } from "@/components/Screen";
import { Notice, Txt } from "@/components/ui";
import { fetchBookmarkedEvents } from "@/lib/api";
import { today } from "@/lib/dates";
import { useSession } from "@/lib/session";

export default function BookmarksScreen() {
  const userId = useSession().user?.id;
  const query = useQuery({
    queryKey: ["account", userId, "bookmarked-events"],
    enabled: !!userId,
    queryFn: () => fetchBookmarkedEvents(userId!),
  });

  const events = [...(query.data ?? [])].sort((a, b) => (a.start_at ?? "").localeCompare(b.start_at ?? ""));
  const upcoming = events.filter((event) => (event.start_at ?? "") >= today());
  const past = events.filter((event) => (event.start_at ?? "") < today()).reverse();

  return (
    <Screen title="Mes favoris">
      {query.isError ? (
        <Notice text="Vos favoris n'ont pas pu être chargés." onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <Notice loading text="Chargement de vos favoris…" />
      ) : events.length === 0 ? (
        <Notice text="Vous n'avez pas encore de favori. Touchez l'icône favori sur un événement pour l'ajouter ici." />
      ) : (
        <>
          {upcoming.map((event) => (
            <EventCard key={event.id} event={event} showDate />
          ))}
          {past.length > 0 && (
            <Txt weight="semibold" size={17} tone="muted">
              Événements passés
            </Txt>
          )}
          {past.map((event) => (
            <EventCard key={event.id} event={event} showDate past />
          ))}
        </>
      )}
    </Screen>
  );
}
