import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";

// Charte du site : globals.css et tailwind.config.ts.
const NIGHT = "#1B263B";
const CREAM = "#FAF3EC";

const brand = {
  night: NIGHT,
  peach: "#F2AA8D",
  violet: "#B8A9D9",
  /** Texte posé sur la pêche, le violet ou une teinte de jour. */
  onBrand: NIGHT,
  tipeee: "#D8485A",
  green: "#10B981",
};

const light = {
  ...brand,
  dark: false,
  bg: CREAM,
  surface: "#FFFFFF",
  ink: NIGHT,
  muted: "#5B6474",
  line: "#D8D3CD",
  field: "#FFFFFF",
  soft: "#1B263B12",
  primary: NIGHT,
  onPrimary: CREAM,
  danger: "#C62828",
};

export type Palette = typeof light;

const dark: Palette = {
  ...brand,
  dark: true,
  bg: NIGHT,
  surface: "#243447",
  ink: CREAM,
  muted: "#BDB9B8",
  line: "#3D4A5E",
  field: "#2D3A4E",
  soft: "#FFFFFF1A",
  primary: CREAM,
  onPrimary: NIGHT,
  danger: "#FF8A80",
};

/** Un seul arrondi pour toute l'app, `tag` pour les étiquettes (cf. tailwind.config.ts). */
export const radius = { md: 10, tag: 6 } as const;

export const shadow = (palette: Palette) =>
  palette.dark ? null : { boxShadow: "0 1px 3px rgba(27,38,59,0.12)" };

export type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "ephemeride:theme";

const ThemeContext = createContext<{
  palette: Palette;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}>({ palette: light, preference: "system", setPreference: () => {} });

/** Applique le choix aux éléments natifs (sélecteurs de date, clavier). */
function applyToSystem(preference: ThemePreference) {
  if (Platform.OS !== "web") Appearance.setColorScheme(preference === "system" ? "auto" : preference);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setState] = useState<ThemePreference>("system");

  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored !== "light" && stored !== "dark") return;
      setState(stored);
      applyToSystem(stored);
    });
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setState(next);
    applyToSystem(next);
    void AsyncStorage.setItem(STORAGE_KEY, next);
  }, []);

  const isDark = (preference === "system" ? system : preference) === "dark";
  const value = useMemo(
    () => ({ palette: isDark ? dark : light, preference, setPreference }),
    [isDark, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export const usePalette = (): Palette => useContext(ThemeContext).palette;
