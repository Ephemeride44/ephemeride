import { readFileSync } from "node:fs";
import path from "node:path";

import type { ConfigContext, ExpoConfig } from "expo/config";

const env: Record<string, string | undefined> = process.env;

const NIGHT = "#1B263B";

/**
 * Version lue dans `VERSION`, au format `AA.MM.JJ.n` (n-ième version du jour).
 * Le code de version Android en découle et croît avec elle : 27.01.01.1 → 27010101.
 */
function readVersion(): { name: string; code: number } {
  const name = readFileSync(path.join(__dirname, "VERSION"), "utf8").trim();
  const match = /^(\d{2})\.(\d{2})\.(\d{2})\.(\d{1,2})$/.exec(name);
  if (!match) throw new Error(`VERSION doit s'écrire AA.MM.JJ.n, pas ${name}`);
  const [, year, month, day, build] = match;
  return { name, code: Number(`${year}${month}${day}${build.padStart(2, "0")}`) };
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const version = readVersion();
  return {
    ...config,
    name: "Éphéméride",
    slug: "ephemeride",
    scheme: "ephemeride",
    version: version.name,
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    ios: {
      bundleIdentifier: "link.ephemeride.app",
      buildNumber: String(version.code),
      supportsTablet: false,
    },
    android: {
      package: "link.ephemeride.app",
      versionCode: version.code,
      // La session est rangée dans les données de l'app : pas de copie dans les
      // sauvegardes Google.
      allowBackup: false,
      adaptiveIcon: {
        backgroundColor: NIGHT,
        foregroundImage: "./assets/android-icon-foreground.png",
        monochromeImage: "./assets/android-icon-monochrome.png",
      },
    },
    web: { bundler: "metro", output: "single" },
    plugins: [
      "expo-router",
      "expo-image",
      ["expo-splash-screen", { image: "./assets/splash.png", backgroundColor: NIGHT, imageWidth: 180 }],
      [
        "expo-image-picker",
        {
          photosPermission: "Éphéméride accède à vos photos pour ajouter une affiche ou une photo de profil.",
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      "@react-native-community/datetimepicker",
    ],
    experiments: { typedRoutes: true },
    extra: {
      siteUrl: (env.EPHEMERIDE_SITE_URL || "https://ephemeride.link").replace(/\/+$/, ""),
      // Configuration publique embarquée à la construction (scripts/site-config.mjs).
      // Sans elle, l'app la demande au site à son premier lancement.
      supabaseUrl: env.EPHEMERIDE_SUPABASE_URL || null,
      supabaseAnonKey: env.EPHEMERIDE_SUPABASE_ANON_KEY || null,
      departments: (env.EPHEMERIDE_DEPARTMENTS ?? "").split(",").filter(Boolean),
    },
  };
};
