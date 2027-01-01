import { View } from "react-native";

import type { DateTimeFieldProps } from "@/components/DateTimeField";
import { FieldLabel } from "@/components/ui";
import { usePalette } from "@/lib/theme";

/** Version navigateur, pour le développement : le sélecteur natif n'y existe pas. */
export function DateTimeField({ label, mode, value, onChange, minimum }: DateTimeFieldProps) {
  const palette = usePalette();
  return (
    <View style={{ flex: 1 }}>
      <FieldLabel>{label}</FieldLabel>
      <input
        aria-label={label}
        type={mode}
        value={value}
        min={minimum}
        onChange={(e) => onChange(e.target.value)}
        style={{ height: 46, borderRadius: 10, border: `1px solid ${palette.line}`, background: palette.field, color: palette.ink }}
      />
    </View>
  );
}
