import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArrowUp, Bell, Plus, SlidersHorizontal } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View, type FlatList, type ScrollViewInstance, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AgendaList } from "@/components/AgendaList";
import { Calendar } from "@/components/Calendar";
import { Chips } from "@/components/Chips";
import { SelectField } from "@/components/SelectField";
import { Sheet } from "@/components/Sheet";
import { TipeeeBanner, useTipeeeUrl } from "@/components/TipeeeBanner";
import { Avatar, Button, FieldLabel, IconButton, Notice, Txt } from "@/components/ui";
import { ViewToggle, type AgendaView } from "@/components/ViewToggle";
import { useCategories } from "@/hooks/useCategories";
import { useCategoryFilter } from "@/hooks/useCategoryFilter";
import { useNotifications } from "@/hooks/useNotifications";
import { agendaRows, type AgendaRow } from "@/lib/agenda";
import { fetchLastUpdate, fetchPastEvents, fetchUpcomingEvents } from "@/lib/api";
import { formatUpdatedAt } from "@/lib/dates";
import { applyFilters, filterOptions, hasFilters, type Filters } from "@/lib/filters";
import { openLink, openSitePage } from "@/lib/links";
import { avatarUrl, displayName, useSession } from "@/lib/session";
import { usePalette } from "@/lib/theme";

const LOGOS = {
  dark: require("../../assets/logo-dark.png"),
  light: require("../../assets/logo-light.png"),
};

const BAR_HEIGHT = 60;
/** Défilement, en pixels, à partir duquel on propose de remonter. */
const BACK_TO_TOP_FROM = 300;

export default function HomeScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<AgendaView>("list");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);

  const upcoming = useQuery({ queryKey: ["events", "upcoming"], queryFn: () => fetchUpcomingEvents() });
  const past = useQuery({ queryKey: ["events", "past"], queryFn: fetchPastEvents, enabled: pastOpen });
  const lastUpdate = useQuery({ queryKey: ["events", "last-update"], queryFn: fetchLastUpdate });

  const allCategories = useCategories();
  const [categories, setCategories] = useCategoryFilter(allCategories);
  const [department, setDepartment] = useState<string | null>(null);
  const filters = useMemo<Filters>(() => ({ department, categories }), [department, categories]);

  const visible = useMemo(() => applyFilters(upcoming.data ?? [], filters), [upcoming.data, filters]);
  const options = useMemo(() => filterOptions(upcoming.data ?? [], allCategories, categories), [upcoming.data, allCategories, categories]);
  const rows = useMemo<AgendaRow[]>(() => {
    if (!upcoming.data) return [];
    const pastRows = pastOpen ? agendaRows(applyFilters(past.data ?? [], filters), true) : [];
    return [...agendaRows(visible), { kind: "past-toggle", key: "past-toggle" }, ...pastRows];
  }, [upcoming.data, visible, pastOpen, past.data, filters]);

  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([upcoming.refetch(), lastUpdate.refetch(), pastOpen && past.refetch()]);
    setRefreshing(false);
  };

  const list = useRef<FlatList<AgendaRow>>(null);
  const calendar = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const onScroll: ScrollViewProps["onScroll"] = (event) => setScrolled(event.nativeEvent.contentOffset.y > BACK_TO_TOP_FROM);
  const backToTop = () => {
    list.current?.scrollToOffset({ offset: 0 });
    calendar.current?.scrollTo({ y: 0 });
  };

  const updatedAt = formatUpdatedAt(lastUpdate.data ?? null);
  const bottomInset = BAR_HEIGHT + insets.bottom + 48;

  const intro = (
    <View style={styles.intro}>
      {upcoming.data && (
        <Txt size={12} tone="muted" style={{ textAlign: "center" }}>
          <Txt size={12} tone="muted" weight="bold">
            {visible.length}
          </Txt>
          {visible.length > 1 ? " événements recensés." : " événement recensé."}
          {updatedAt && ` Dernière mise à jour : ${updatedAt}`}
        </Txt>
      )}
      <TipeeeBanner />
      {upcoming.data && visible.length === 0 && view === "list" && (
        <Notice text="Aucun événement à venir ne correspond à votre recherche." />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
      <TopBar onLogoPress={backToTop} />
      {view === "list" ? (
        <AgendaList
          ref={list}
          onScroll={onScroll}
          rows={rows}
          header={intro}
          bottomInset={bottomInset}
          pastOpen={pastOpen}
          onTogglePast={() => setPastOpen(!pastOpen)}
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          empty={
            upcoming.isError ? (
              <Notice text="L'agenda n'a pas pu être chargé. Vérifiez votre connexion." onRetry={() => void upcoming.refetch()} />
            ) : (
              <Notice loading text="Chargement de l'agenda…" />
            )
          }
          footer={
            <>
              {pastOpen && past.isPending && <Notice loading text="Chargement des événements passés…" />}
              {pastOpen && past.isError && (
                <Notice text="Les événements passés n'ont pas pu être chargés." onRetry={() => void past.refetch()} />
              )}
              <Footer />
            </>
          }
        />
      ) : (
        <ScrollView
          ref={calendar}
          onScroll={onScroll}
          scrollEventThrottle={100}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomInset }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
        >
          {intro}
          <View style={{ height: 16 }} />
          <Calendar filters={filters} />
        </ScrollView>
      )}

      {scrolled && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour vers le haut"
          onPress={backToTop}
          style={[
            styles.backToTop,
            { bottom: BAR_HEIGHT + insets.bottom + 16, backgroundColor: palette.surface, borderColor: palette.line },
          ]}
        >
          <ArrowUp size={22} color={palette.ink} />
        </Pressable>
      )}

      <BottomBar
        view={view}
        onViewChange={(next) => {
          setView(next);
          setScrolled(false);
        }}
        filtered={hasFilters(filters)}
        onOpenFilters={() => setFiltersOpen(true)}
      />

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtres">
        <View style={{ gap: 16 }}>
          {options.categories.length > 0 && (
            <View>
              <FieldLabel>Catégories</FieldLabel>
              <Chips
                label="Catégories"
                options={options.categories}
                selected={categories}
                onToggle={(id) =>
                  setCategories(categories.includes(id) ? categories.filter((c) => c !== id) : [...categories, id])
                }
              />
            </View>
          )}
          <SelectField
            label="Département"
            value={department}
            options={options.department}
            onChange={setDepartment}
            placeholder="Tous les départements"
            allLabel="Tous les départements"
          />
          <Button label="Voir les événements" onPress={() => setFiltersOpen(false)} />
          {hasFilters(filters) && (
            <Button
              label="Réinitialiser"
              variant="ghost"
              onPress={() => {
                setDepartment(null);
                if (categories.length > 0) setCategories([]);
              }}
            />
          )}
        </View>
      </Sheet>
    </View>
  );
}

/** En-tête fixe : le logo, qui ramène en haut, les notifications et le compte. */
function TopBar({ onLogoPress }: { onLogoPress: () => void }) {
  const palette = usePalette();
  const { user, loading } = useSession();
  const { unread } = useNotifications();

  return (
    <View style={[styles.topBar, { borderColor: palette.line }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Éphéméride, retour vers le haut" onPress={onLogoPress} style={{ flex: 1 }}>
        <Image source={palette.dark ? LOGOS.dark : LOGOS.light} style={styles.logo} contentFit="contain" contentPosition="left" />
      </Pressable>
      {user && (
        <IconButton icon={Bell} label="Notifications" badge={unread.length > 0} onPress={() => router.push("/notifications")} />
      )}
      {user ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Mon compte" hitSlop={6} onPress={() => router.push("/compte")}>
          <Avatar name={displayName(user)} uri={avatarUrl(user)} size={34} />
        </Pressable>
      ) : (
        !loading && <Button label="Connexion" variant="ghost" small onPress={() => router.push("/connexion")} style={{ paddingHorizontal: 6 }} />
      )}
    </View>
  );
}

interface BottomBarProps {
  view: AgendaView;
  onViewChange: (view: AgendaView) => void;
  filtered: boolean;
  onOpenFilters: () => void;
}

/** Barre du bas, reprise du site sur mobile. */
function BottomBar({ view, onViewChange, filtered, onOpenFilters }: BottomBarProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { backgroundColor: palette.bg, borderColor: palette.line, paddingBottom: insets.bottom }]}>
      <View style={styles.barContent}>
        <ViewToggle value={view} onChange={onViewChange} />
        <IconButton icon={SlidersHorizontal} label="Filtres" badge={filtered} onPress={onOpenFilters} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Proposer un événement"
        onPress={() => router.push("/proposer")}
        style={({ pressed }) => [styles.add, { backgroundColor: palette.peach, opacity: pressed ? 0.85 : 1 }]}
      >
        <Plus size={28} color={palette.onBrand} />
      </Pressable>
    </View>
  );
}

function Footer() {
  const tipeee = useTipeeeUrl();
  return (
    <View style={styles.footer}>
      <Txt size={12} tone="muted" upper style={{ textAlign: "center" }}>
        L&apos;agenda culturel et citoyen du vignoble nantais
      </Txt>
      <FooterLink label="Conditions d'utilisation" onPress={() => void openSitePage("/conditions")} />
      <FooterLink label="Confidentialité des données" onPress={() => void openSitePage("/confidentialite")} />
      {tipeee && <FooterLink label="Nous soutenir sur Tipeee" onPress={() => void openLink(tipeee)} />}
    </View>
  );
}

const FooterLink = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="link" hitSlop={4} onPress={onPress} style={{ paddingVertical: 8 }}>
    <Txt size={13} tone="muted" style={{ textDecorationLine: "underline" }}>
      {label}
    </Txt>
  </Pressable>
);

const styles = StyleSheet.create({
  topBar: { height: 60, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, borderBottomWidth: 1 },
  logo: { height: 44, width: "100%" },
  intro: { paddingTop: 16, gap: 12 },
  backToTop: {
    position: "absolute",
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 14px rgba(0,0,0,0.2)",
  },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
  barContent: { height: BAR_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  add: {
    position: "absolute",
    top: -30,
    left: "50%",
    marginLeft: -30,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 6px 18px rgba(0,0,0,0.28)",
  },
  footer: { alignItems: "center", paddingTop: 40, gap: 2 },
});
