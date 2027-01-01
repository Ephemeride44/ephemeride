import { Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/ui";
import { radius, usePalette } from "@/lib/theme";

interface ChipsProps<T extends string | number> {
  label: string;
  options: { value: T; label: string; accessibilityLabel?: string }[];
  selected: T[];
  onToggle: (value: T) => void;
}

/** Choix en un geste, un ou plusieurs selon l'usage. */
export function Chips<T extends string | number>({ label, options, selected, onToggle }: ChipsProps<T>) {
  const palette = usePalette();
  return (
    <View accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={option.accessibilityLabel}
            accessibilityState={{ selected: active }}
            onPress={() => onToggle(option.value)}
            style={[
              styles.chip,
              active
                ? { backgroundColor: palette.violet, borderColor: palette.violet }
                : { backgroundColor: palette.field, borderColor: palette.line },
            ]}
          >
            <Txt size={14} weight={active ? "semibold" : "regular"} tone={active ? "onBrand" : "ink"}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minWidth: 42, minHeight: 42, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12 },
});
