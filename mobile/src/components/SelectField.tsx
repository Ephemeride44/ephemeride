import { Check, ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Sheet } from "@/components/Sheet";
import { Field, FieldLabel, Txt } from "@/components/ui";
import type { Option } from "@/lib/filters";
import { radius, usePalette } from "@/lib/theme";

interface SelectFieldProps {
  label: string;
  value: string | null;
  options: Option[];
  onChange: (value: string | null) => void;
  placeholder: string;
  /** Libellé du choix « tout », pour les filtres. */
  allLabel?: string;
}

/** À partir de ce nombre de choix, on propose une recherche. */
const SEARCH_FROM = 15;

export function SelectField({ label, value, options, onChange, placeholder, allLabel }: SelectFieldProps) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = options.find((option) => option.value === value);
  const visible = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));

  const choose = (next: string | null) => {
    onChange(next);
    setOpen(false);
    setSearch("");
  };

  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${selected?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={[styles.trigger, { backgroundColor: palette.field, borderColor: palette.line }]}
      >
        <Txt tone={selected ? "ink" : "muted"} style={{ flex: 1 }} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Txt>
        <ChevronDown size={18} color={palette.muted} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        {options.length >= SEARCH_FROM && <Field value={search} onChangeText={setSearch} placeholder="Rechercher…" />}
        {allLabel && !search && <Choice label={allLabel} selected={value === null} onPress={() => choose(null)} />}
        {visible.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            selected={option.value === value}
            onPress={() => choose(option.value)}
          />
        ))}
      </Sheet>
    </View>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, pressed && { backgroundColor: palette.soft }]}
    >
      <Txt weight={selected ? "semibold" : "regular"} style={{ flex: 1 }}>
        {label}
      </Txt>
      {selected && <Check size={18} color={palette.violet} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  choice: { minHeight: 48, flexDirection: "row", alignItems: "center", borderRadius: radius.md, paddingHorizontal: 12 },
});
