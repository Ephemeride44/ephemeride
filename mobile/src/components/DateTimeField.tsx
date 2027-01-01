import DateTimePicker from "@react-native-community/datetimepicker";
import { CalendarDays, Clock, X } from "lucide-react-native";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Button, FieldLabel, Txt } from "@/components/ui";
import { formatDayMonth, fromISODate, toISODate } from "@/lib/dates";
import { radius, usePalette } from "@/lib/theme";

export interface DateTimeFieldProps {
  label: string;
  mode: "date" | "time";
  /** `AAAA-MM-JJ` ou `HH:MM`. Vide si rien n'est choisi. */
  value: string;
  onChange: (value: string) => void;
  minimum?: string;
  /** Permet d'effacer la valeur. */
  optional?: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

function toDate(mode: DateTimeFieldProps["mode"], value: string, minimum?: string): Date {
  if (mode === "date") return value || minimum ? fromISODate(value || minimum!) : new Date();
  const date = new Date();
  const [hours, minutes] = value ? value.split(":").map(Number) : [20, 0];
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function DateTimeField({ label, mode, value, onChange, minimum, optional }: DateTimeFieldProps) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const Icon = mode === "date" ? CalendarDays : Clock;
  const shown = value && (mode === "date" ? formatDayMonth(fromISODate(value)) : value.replace(":", "h"));

  const choose = (date: Date) => {
    // Sur iPhone, la roue reste affichée pendant le choix.
    if (Platform.OS !== "ios") setOpen(false);
    onChange(mode === "date" ? toISODate(date) : `${pad(date.getHours())}:${pad(date.getMinutes())}`);
  };

  return (
    <View style={{ flex: 1 }}>
      <FieldLabel>{label}</FieldLabel>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${shown || "à choisir"}`}
        onPress={() => setOpen(true)}
        style={[styles.trigger, { backgroundColor: palette.field, borderColor: palette.line }]}
      >
        <Icon size={18} color={palette.muted} />
        <Txt tone={value ? "ink" : "muted"} style={{ flex: 1 }} numberOfLines={1}>
          {shown || "Choisir"}
        </Txt>
        {optional && value ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Effacer : ${label}`} hitSlop={12} onPress={() => onChange("")}>
            <X size={16} color={palette.muted} />
          </Pressable>
        ) : null}
      </Pressable>
      {open && (
        <DateTimePicker
          mode={mode}
          value={toDate(mode, value, minimum)}
          minimumDate={mode === "date" && minimum ? fromISODate(minimum) : undefined}
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onValueChange={(_event, date) => choose(date)}
          onDismiss={() => setOpen(false)}
        />
      )}
      {open && Platform.OS === "ios" && <Button label="Terminé" variant="outline" small onPress={() => setOpen(false)} />}
    </View>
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
    paddingHorizontal: 12,
  },
});
