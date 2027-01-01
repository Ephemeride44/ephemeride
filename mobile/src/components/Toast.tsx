import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Txt } from "@/components/ui";
import { radius } from "@/lib/theme";

interface Message {
  title: string;
  description?: string;
  error?: boolean;
}

const ToastContext = createContext<(message: Message) => void>(() => {});

const DURATION_MS = 4000;

/** Messages brefs en haut de l'écran (équivalent des toasts du site). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<Message | null>(null);
  const show = useCallback((next: Message) => setMessage(next), []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message && (
        <View pointerEvents="none" style={[styles.wrapper, { top: insets.top + 8 }]}>
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[styles.toast, { backgroundColor: message.error ? "#B3261E" : "#14532D" }]}
          >
            <Txt weight="semibold" style={styles.text}>
              {message.title}
            </Txt>
            {message.description && (
              <Txt size={13} style={styles.text}>
                {message.description}
              </Txt>
            )}
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrapper: { position: "absolute", left: 16, right: 16 },
  toast: { borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, boxShadow: "0 6px 24px rgba(0,0,0,0.3)" },
  text: { color: "#FFFFFF" },
});
