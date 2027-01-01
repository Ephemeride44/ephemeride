import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { DayEventCard } from "@/components/DayEventCard";
import { Sheet } from "@/components/Sheet";
import { IconButton, Notice, Txt } from "@/components/ui";
import { eventsByDay } from "@/lib/agenda";
import { fetchMonthEvents } from "@/lib/api";
import { weekdayColor, withAlpha } from "@/lib/colors";
import { addMonths, daysOfWeek, formatDayMonth, fromISODate, monthNames, today, toISODate } from "@/lib/dates";
import { applyFilters, type Filters } from "@/lib/filters";
import { capitalize, plural } from "@/lib/text";
import { radius, usePalette } from "@/lib/theme";
import type { AgendaEvent } from "@/lib/types";

/** Taille d'une bulle selon le nombre d'événements (1 à 5 et plus), en part de la largeur de colonne. */
const BUBBLE_SIZES = [0.46, 0.6, 0.72, 0.82, 0.9];

interface CalendarProps {
  filters: Filters;
  organizationId?: string;
}

/** Calendrier « Constellation » : une bulle par jour, d'autant plus grande qu'il s'y passe des choses. */
export function Calendar({ filters, organizationId }: CalendarProps) {
  const palette = usePalette();
  const [month, setMonth] = useState(() => addMonths(new Date(), 0));
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const query = useQuery({
    queryKey: ["events", "month", toISODate(month), organizationId],
    queryFn: () => fetchMonthEvents(month, organizationId),
  });
  const days = useMemo(() => eventsByDay(applyFilters(query.data ?? [], filters)), [query.data, filters]);

  const goTo = (offset: number) => {
    setSelected(null);
    setMonth(addMonths(month, offset));
  };

  return (
    <View>
      <View style={styles.header}>
        <Txt accessibilityRole="header" weight="display" size={28}>
          {monthNames[month.getMonth()]}
        </Txt>
        <Txt tone="muted" style={{ flex: 1 }}>
          {month.getFullYear()}
        </Txt>
        {query.isFetching && <ActivityIndicator color={palette.violet} />}
        <IconButton icon={ChevronLeft} label="Mois précédent" color={palette.ink} onPress={() => goTo(-1)} />
        <IconButton icon={ChevronRight} label="Mois suivant" color={palette.ink} onPress={() => goTo(1)} />
      </View>

      <Month
        month={month}
        days={days}
        selected={selected}
        onSelect={(key) => {
          setSelected(key);
          setOpen(true);
        }}
      />

      {query.isError ? (
        <Notice text="Le calendrier n'a pas pu être chargé." onRetry={() => void query.refetch()} />
      ) : (
        query.isSuccess && days.size === 0 && <Notice text="Aucun événement ce mois-ci." />
      )}

      <Sheet open={open && selected !== null} onClose={() => setOpen(false)}>
        {selected && <Day date={fromISODate(selected)} events={days.get(selected) ?? []} />}
      </Sheet>
    </View>
  );
}

interface MonthProps {
  month: Date;
  days: Map<string, AgendaEvent[]>;
  selected: string | null;
  onSelect: (key: string) => void;
}

function Month({ month, days, selected, onSelect }: MonthProps) {
  const palette = usePalette();
  const [width, setWidth] = useState(0);
  const cell = width / 7;
  const height = Math.min(Math.max(cell, 46), 76);

  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  // Semaine commençant le lundi.
  const offset = (month.getDay() + 6) % 7;
  const dates = Array.from({ length: dayCount }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1));
  const now = today();

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: "row" }}>
        {["L", "M", "M", "J", "V", "S", "D"].map((letter, i) => (
          <Txt key={i} size={11} weight="bold" tone="muted" style={styles.letter}>
            {letter}
          </Txt>
        ))}
      </View>
      {width > 0 && (
        <View style={styles.grid}>
          <View style={{ width: cell * offset }} />
          {dates.map((date) => {
            const key = toISODate(date);
            const count = days.get(key)?.length ?? 0;
            const color = weekdayColor(date);
            const size = count === 0 ? 8 : Math.min(cell * BUBBLE_SIZES[Math.min(count, 5) - 1], height * 0.86);
            const isToday = key === now;
            return (
              <Pressable
                key={key}
                disabled={count === 0}
                accessibilityRole={count > 0 ? "button" : undefined}
                accessibilityLabel={count > 0 ? `${formatDayMonth(date)}, ${plural(count, "événement")}` : undefined}
                accessibilityElementsHidden={count === 0}
                onPress={() => onSelect(key)}
                // Arrondi vers le bas : sept colonnes doivent tenir sur la ligne.
                style={[styles.center, { width: Math.floor(cell * 100) / 100, height }]}
              >
                {selected === key && (
                  <View style={[styles.ring, { width: size + 10, height: size + 10, borderRadius: size, borderColor: palette.peach }]} />
                )}
                <View
                  style={[
                    styles.center,
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: count === 0 ? withAlpha(color, 0.32) : color,
                    },
                    count >= 2 && { boxShadow: `0 4px 14px ${withAlpha(color, 0.5)}` },
                    isToday && { borderWidth: 2, borderColor: palette.peach },
                  ]}
                >
                  {count > 0 && (
                    <Txt weight="display" size={Math.max(10, Math.round(size * 0.4))} tone="onBrand">
                      {date.getDate()}
                    </Txt>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Day({ date, events }: { date: Date; events: AgendaEvent[] }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.day}>
        <View style={[styles.dayBadge, { backgroundColor: weekdayColor(date) }]}>
          <Txt weight="display" size={22} tone="onBrand" style={{ lineHeight: 26 }}>
            {date.getDate()}
          </Txt>
          <Txt weight="bold" size={9} tone="onBrand" upper>
            {daysOfWeek[date.getDay()].slice(0, 3)}.
          </Txt>
        </View>
        <View>
          <Txt weight="display" size={18}>
            {capitalize(formatDayMonth(date))}
          </Txt>
          <Txt size={13} tone="muted">
            {plural(events.length, "événement")} ce jour-là
          </Txt>
        </View>
      </View>
      {events.map((event) => (
        <DayEventCard key={event.id} event={event} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  letter: { flex: 1, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  center: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", borderWidth: 2, borderStyle: "dashed" },
  day: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayBadge: { width: 54, height: 54, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
