import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, useNativeGesture, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Txt } from "@/components/ui";
import { radius, usePalette } from "@/lib/theme";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

const DURATION_MS = 220;
/** Part du tiroir à descendre, ou vitesse du geste (px/s), pour le fermer. */
const CLOSE_RATIO = 0.3;
const CLOSE_VELOCITY = 600;

/**
 * Tiroir qui monte du bas de l'écran. Se ferme en le faisant glisser vers le
 * bas, en touchant la poignée ou le fond, ou avec « retour ».
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();

  /** Descente du tiroir, en pixels : 0 ouvert, sa hauteur une fois fermé. */
  const offset = useSharedValue(screen);
  const height = useSharedValue(screen);
  const scrollY = useSharedValue(0);
  /** Partie du geste qui a servi à remonter le contenu, et non à descendre le tiroir. */
  const scrolled = useSharedValue(0);

  // Reste affiché le temps de l'animation de fermeture.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      scrollY.set(0);
      offset.set(withTiming(0, { duration: DURATION_MS }));
    } else {
      offset.set(
        withTiming(height.get(), { duration: DURATION_MS }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [open, offset, height, scrollY]);

  const scroll = useNativeGesture({});
  const drag = usePanGesture({
    activeOffsetY: 6,
    failOffsetX: [-24, 24],
    simultaneousWith: scroll,
    onActivate: () => {
      scrolled.set(0);
    },
    onUpdate: (event) => {
      if (scrollY.get() > 0 && offset.get() === 0) scrolled.set(event.translationY);
      else offset.set(Math.max(0, event.translationY - scrolled.get()));
    },
    onDeactivate: (event) => {
      if (offset.get() === 0) return;
      const far = offset.get() > height.get() * CLOSE_RATIO;
      if (!event.canceled && event.velocityY > -CLOSE_VELOCITY && (far || event.velocityY > CLOSE_VELOCITY)) scheduleOnRN(onClose);
      else offset.set(withSpring(0, { overshootClamping: true }));
    },
  });
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, offset.get() / height.get()) }));

  return (
    <Modal visible={mounted} transparent onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.container}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable accessibilityLabel="Fermer" style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <GestureDetector gesture={drag}>
          <Animated.View
            onLayout={(event) => height.set(event.nativeEvent.layout.height)}
            style={[styles.sheet, { backgroundColor: palette.bg, borderColor: palette.line }, sheetStyle]}
          >
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer le tiroir" onPress={onClose} style={styles.handleArea}>
              <View style={[styles.handle, { backgroundColor: palette.muted }]} />
            </Pressable>
            {title && (
              <Txt weight="display" size={18} style={styles.title}>
                {title}
              </Txt>
            )}
            <GestureDetector gesture={scroll}>
              <Animated.ScrollView
                onScroll={onScroll}
                scrollEventThrottle={16}
                bounces={false}
                overScrollMode="never"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 + insets.bottom }}
              >
                {children}
              </Animated.ScrollView>
            </GestureDetector>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "flex-end" },
  // Léger : la liste, filtrée en direct, reste lisible derrière.
  backdrop: { backgroundColor: "rgba(0,0,0,0.25)" },
  sheet: {
    maxHeight: "80%",
    borderTopWidth: 1,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    boxShadow: "0 -12px 40px rgba(0,0,0,0.25)",
  },
  handleArea: { height: 36, alignItems: "center", justifyContent: "center" },
  handle: { width: 48, height: 5, borderRadius: 3, opacity: 0.6 },
  title: { textAlign: "center", marginBottom: 12 },
});
