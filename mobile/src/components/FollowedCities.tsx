import { Plus, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Button, Field, Txt } from "@/components/ui";
import { useFollowed } from "@/hooks/useFollowed";
import { radius, usePalette } from "@/lib/theme";

/** Communes suivies : ajout par saisie libre, retrait d'un geste. */
export function FollowedCities() {
  const palette = usePalette();
  const { followed, setFollowed } = useFollowed("cities");
  const [city, setCity] = useState("");

  const add = () => {
    const name = city.trim();
    if (!name) return;
    setFollowed(name, true);
    setCity("");
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field placeholder="Ajouter une commune" value={city} onChangeText={setCity} onSubmitEditing={add} returnKeyType="done" />
        </View>
        <Button label="Ajouter" icon={Plus} disabled={!city.trim()} onPress={add} />
      </View>
      {followed.length > 0 && (
        <View style={styles.list}>
          {followed.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`Ne plus suivre ${name}`}
              onPress={() => setFollowed(name, false)}
              style={[styles.city, { backgroundColor: palette.soft }]}
            >
              <Txt size={14}>{name}</Txt>
              <X size={15} color={palette.muted} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  city: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, paddingHorizontal: 12, borderRadius: radius.tag },
});
