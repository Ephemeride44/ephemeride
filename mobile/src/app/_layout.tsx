import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Onboarding } from "@/components/Onboarding";
import { ToastProvider } from "@/components/Toast";
import { Notice } from "@/components/ui";
import { AppConfigContext } from "@/lib/appConfig";
import { loadConfig, type AppConfig } from "@/lib/config";
import { fontAssets } from "@/lib/fonts";
import { SessionProvider } from "@/lib/session";
import { initSupabase } from "@/lib/supabase";
import { ThemeProvider, useTheme } from "@/lib/theme";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

// Recharge ce qui a vieilli quand on revient dans l'app.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
}

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts(fontAssets);
  const fontsReady = fontsLoaded || Boolean(fontsError);
  return (
    <SafeAreaProvider>
      <ThemeProvider>{fontsReady && <App />}</ThemeProvider>
    </SafeAreaProvider>
  );
}

function App() {
  const { palette } = useTheme();
  const [state, setState] = useState<"loading" | "unreachable" | AppConfig>("loading");

  useEffect(() => {
    if (state !== "loading") return;
    void loadConfig().then((config) => {
      if (config) initSupabase(config);
      setState(config ?? "unreachable");
    });
  }, [state]);

  useEffect(() => {
    if (state !== "loading") void SplashScreen.hideAsync();
  }, [state]);

  if (typeof state === "string") {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: palette.bg }}>
        {state === "loading" ? (
          <Notice loading text="Chargement…" />
        ) : (
          <Notice
            text="Éphéméride est injoignable. Vérifiez votre connexion à Internet."
            onRetry={() => setState("loading")}
          />
        )}
      </View>
    );
  }

  return (
    <AppConfigContext.Provider value={state}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <ToastProvider>
            <StatusBar style={palette.dark ? "light" : "dark"} />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
              <Stack.Screen name="proposer" options={{ animation: "slide_from_bottom" }} />
            </Stack>
            <Onboarding />
          </ToastProvider>
        </SessionProvider>
      </QueryClientProvider>
    </AppConfigContext.Provider>
  );
}
