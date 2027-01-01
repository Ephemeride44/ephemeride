import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { Heart, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { IconButton, Txt } from "@/components/ui";
import { fetchTipeeeUrl } from "@/lib/api";
import { openLink } from "@/lib/links";
import { radius, usePalette } from "@/lib/theme";

const DISMISSED_KEY = "ephemeride:tipeee-dismissed";

export const useTipeeeUrl = () =>
  useQuery({ queryKey: ["tipeee"], queryFn: fetchTipeeeUrl, staleTime: 5 * 60_000 }).data ?? null;

/** Bandeau de soutien, tant qu'il n'est pas masqué. Le lien reste ensuite en bas de l'agenda. */
export function TipeeeBanner() {
  const palette = usePalette();
  const url = useTipeeeUrl();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    void AsyncStorage.getItem(DISMISSED_KEY).then((value) => setDismissed(value === "1"));
  }, []);

  if (!url || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    void AsyncStorage.setItem(DISMISSED_KEY, "1");
  };

  return (
    <View style={[styles.banner, { backgroundColor: palette.dark ? "#D8485A26" : "#FFF1F2" }]}>
      <Pressable accessibilityRole="link" onPress={() => void openLink(url)} style={styles.link}>
        <Heart size={18} color={palette.tipeee} fill={palette.tipeee} />
        <Txt size={13} weight="semibold" style={{ flex: 1 }}>
          Soutenez Éphéméride sur Tipeee
        </Txt>
      </Pressable>
      <IconButton icon={X} size={16} label="Masquer le bandeau de soutien" onPress={dismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", borderRadius: radius.md, paddingLeft: 14 },
  link: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
});
