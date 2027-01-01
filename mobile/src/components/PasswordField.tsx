import { Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Field, IconButton, Txt } from "@/components/ui";
import { passwordScore } from "@/lib/text";
import { usePalette } from "@/lib/theme";

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Nouveau mot de passe : affiche sa robustesse. */
  isNew?: boolean;
}

const LABELS = ["Trop simple", "Faible", "Moyen", "Bon", "Excellent"];
const COLORS = ["#EF4444", "#EF4444", "#F97316", "#10B981", "#10B981"];

export function PasswordField({ label, value, onChange, isNew }: PasswordFieldProps) {
  const palette = usePalette();
  const [visible, setVisible] = useState(false);
  const score = passwordScore(value);
  return (
    <View>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? "new-password" : "current-password"}
        style={{ paddingRight: 48 }}
      />
      <View style={styles.eye}>
        <IconButton
          icon={visible ? EyeOff : Eye}
          size={18}
          label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          onPress={() => setVisible(!visible)}
        />
      </View>
      {isNew && value ? (
        <View style={styles.strength}>
          {[1, 2, 3, 4].map((step) => (
            <View key={step} style={[styles.bar, { backgroundColor: step <= score ? COLORS[score] : palette.line }]} />
          ))}
          <Txt size={12} tone="muted">
            {LABELS[score]}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Aligné sur le champ, sous son libellé.
  eye: { position: "absolute", right: 2, top: 26 },
  strength: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
