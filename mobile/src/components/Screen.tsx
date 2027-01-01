import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { ReactElement, ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type RefreshControlProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton, Txt } from "@/components/ui";
import { usePalette } from "@/lib/theme";

/** Revient à l'écran précédent, ou à l'agenda si l'app s'est ouverte sur celui-ci. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

interface ScreenProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Action à droite du titre. */
  action?: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
}

/** Écran secondaire : retour, titre, contenu défilant qui s'écarte du clavier. */
export function Screen({ title, subtitle, children, action, refreshControl }: ScreenProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <IconButton icon={ArrowLeft} label="Retour" color={palette.ink} onPress={goBack} />
        <Txt accessibilityRole="header" weight="bold" size={19} numberOfLines={1} style={{ flex: 1 }}>
          {title}
        </Txt>
        {action}
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      >
        {subtitle && <Txt tone="muted">{subtitle}</Txt>}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, minHeight: 56 },
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 16 },
});
