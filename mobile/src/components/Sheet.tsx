import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Txt } from "@/components/ui";
import { radius, usePalette } from "@/lib/theme";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/** Tiroir qui monte du bas de l'écran. Se ferme en touchant le fond ou avec « retour ». */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.container}>
        <Pressable accessibilityLabel="Fermer" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: palette.bg, borderColor: palette.line }]}>
          <View style={[styles.handle, { backgroundColor: palette.line }]} />
          {title && (
            <Txt weight="display" size={18} style={styles.title}>
              {title}
            </Txt>
          )}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 + insets.bottom }}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "80%",
    borderTopWidth: 1,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    boxShadow: "0 -12px 40px rgba(0,0,0,0.25)",
  },
  handle: { alignSelf: "center", width: 48, height: 5, borderRadius: 3, marginTop: 10, marginBottom: 12 },
  title: { textAlign: "center", marginBottom: 12 },
});
