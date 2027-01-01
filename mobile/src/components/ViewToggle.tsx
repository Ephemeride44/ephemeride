import { CalendarDays, List } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/ui";
import { radius, usePalette } from "@/lib/theme";

export type AgendaView = "list" | "calendar";

const VIEWS = [
  { value: "list", label: "Liste", icon: List },
  { value: "calendar", label: "Agenda", icon: CalendarDays },
] as const;

/** Bascule liste / calendrier : seul le mode actif montre son nom. */
export function ViewToggle({ value, onChange }: { value: AgendaView; onChange: (view: AgendaView) => void }) {
  const palette = usePalette();
  return (
    <View accessibilityLabel="Mode d'affichage" style={[styles.group, { backgroundColor: palette.soft }]}>
      {VIEWS.map(({ value: view, label, icon: Icon }) => {
        const active = view === value;
        return (
          <Pressable
            key={view}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(view)}
            style={[styles.item, active && { backgroundColor: palette.violet }]}
          >
            <Icon size={20} color={active ? palette.onBrand : palette.muted} />
            {active && (
              <Txt size={12} weight="semibold" tone="onBrand">
                {label}
              </Txt>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: "row", alignSelf: "flex-start", borderRadius: radius.md, padding: 3 },
  item: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: radius.tag + 1, paddingHorizontal: 11 },
});
