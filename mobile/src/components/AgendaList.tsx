import { ChevronDown, ChevronUp } from "lucide-react-native";
import type { ReactElement, Ref } from "react";
import { FlatList, Pressable, StyleSheet, View, type ScrollViewProps } from "react-native";

import { EventCard } from "@/components/EventCard";
import { Txt } from "@/components/ui";
import type { AgendaRow } from "@/lib/agenda";
import { weekdayColor } from "@/lib/colors";
import { daysOfWeek, monthNamesShort } from "@/lib/dates";
import { usePalette } from "@/lib/theme";

interface AgendaListProps {
  rows: AgendaRow[];
  header?: ReactElement;
  footer?: ReactElement;
  empty?: ReactElement;
  bottomInset: number;
  pastOpen?: boolean;
  onTogglePast?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  ref?: Ref<FlatList<AgendaRow>>;
  onScroll?: ScrollViewProps["onScroll"];
}

/** Liste chronologique : séparateurs de mois et frise des jours à gauche. */
export function AgendaList({ rows, header, footer, empty, bottomInset, pastOpen = false, onTogglePast, refreshing = false, onRefresh, ref, onScroll }: AgendaListProps) {
  return (
    <FlatList
      ref={ref}
      onScroll={onScroll}
      scrollEventThrottle={100}
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={({ item }) => {
        if (item.kind === "month") return <MonthDivider label={item.label} />;
        if (item.kind === "event") return <EventRow row={item} />;
        return <PastToggle open={pastOpen} onPress={onTogglePast} />;
      }}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={empty}
      refreshing={refreshing}
      onRefresh={onRefresh}
      initialNumToRender={5}
      windowSize={7}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomInset }}
    />
  );
}

function MonthDivider({ label }: { label: string }) {
  const palette = usePalette();
  return (
    <View style={styles.month}>
      <View style={[styles.rule, { backgroundColor: palette.line }]} />
      <Txt accessibilityRole="header" weight="semibold" size={19}>
        {label}
      </Txt>
      <View style={[styles.rule, { backgroundColor: palette.line }]} />
    </View>
  );
}

function PastToggle({ open, onPress }: { open: boolean; onPress?: () => void }) {
  const palette = usePalette();
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} style={styles.past}>
      <Txt weight="semibold" size={19}>
        Événements passés
      </Txt>
      <Icon size={24} color={palette.ink} />
    </Pressable>
  );
}

function EventRow({ row: { event, start, firstOfDay, past } }: { row: Extract<AgendaRow, { kind: "event" }> }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.thread, { backgroundColor: palette.line }, firstOfDay && { top: 20 }]} />
        {firstOfDay && (
          <View style={{ flexDirection: "row", gap: 8, opacity: past ? 0.7 : 1 }}>
            <View style={[styles.dot, { backgroundColor: weekdayColor(start) }]} />
            <View>
              <Txt size={10} weight="semibold" tone="muted" upper>
                {daysOfWeek[start.getDay()]}
              </Txt>
              <Txt size={30} weight="bold" style={{ lineHeight: 34 }}>
                {start.getDate()}
              </Txt>
              <Txt size={13} weight="semibold">
                {monthNamesShort[start.getMonth()]}
              </Txt>
              <Txt size={13} tone="muted">
                {start.getFullYear()}
              </Txt>
            </View>
          </View>
        )}
      </View>
      <View style={styles.card}>
        <EventCard event={event} past={past} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  month: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 20, marginBottom: 24 },
  past: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, marginTop: 24 },
  rule: { flex: 1, height: 1 },
  row: { flexDirection: "row", gap: 10 },
  rail: { width: 86 },
  thread: { position: "absolute", left: 6, top: 0, bottom: 0, width: 1 },
  dot: { width: 14, height: 14, borderRadius: 7, marginTop: 6 },
  card: { flex: 1, minWidth: 0, paddingBottom: 18 },
});
