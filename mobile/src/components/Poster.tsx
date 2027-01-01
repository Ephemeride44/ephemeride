import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/ui";

interface PosterProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
  /** Étiquettes posées sur l'affiche. */
  children?: ReactNode;
}

/** Affiche d'un événement : la toucher l'ouvre en grand. */
export function Poster({ uri, style, children }: PosterProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel="Voir l'affiche en grand" onPress={() => setOpen(true)} style={style}>
        <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={uri} />
        {children}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent navigationBarTranslucent>
        <Pressable accessibilityLabel="Fermer l'affiche" style={styles.backdrop} onPress={() => setOpen(false)}>
          <Image source={uri} style={{ flex: 1, marginTop: insets.top + 48, marginBottom: insets.bottom + 16 }} contentFit="contain" />
        </Pressable>
        <View style={[styles.close, { top: insets.top + 4 }]}>
          <IconButton icon={X} label="Fermer" color="#FFFFFF" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)", paddingHorizontal: 12 },
  close: { position: "absolute", right: 8 },
});
