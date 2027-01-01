import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

/**
 * Configuration publique de l'app : où se trouvent les données.
 *
 * Le site la publie sur `/.well-known/ephemeride-app.json`. L'app la relit à
 * chaque lancement et la garde pour le suivant : si la base de données
 * déménage, les app déjà installées suivent sans mise à jour.
 */
export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  /** Codes des départements proposés à la saisie. Vide : tous. */
  departments: string[];
}

const STORAGE_KEY = "ephemeride:config";
const TIMEOUT_MS = 10_000;

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AppConfig> & { siteUrl?: string };

export const SITE_URL = extra.siteUrl ?? "https://ephemeride.link";
export const APP_VERSION = Constants.expoConfig?.version ?? "";

/** Lit une configuration reçue de l'extérieur. Null si elle est inutilisable. */
export function parseConfig(value: unknown): AppConfig | null {
  if (!value || typeof value !== "object") return null;
  const { supabaseUrl, supabaseAnonKey, departments } = value as Record<string, unknown>;
  if (typeof supabaseUrl !== "string" || !/^https?:\/\//.test(supabaseUrl)) return null;
  if (typeof supabaseAnonKey !== "string" || !supabaseAnonKey) return null;
  return {
    supabaseUrl,
    supabaseAnonKey,
    departments: Array.isArray(departments) ? departments.filter((d): d is string => typeof d === "string") : [],
  };
}

async function readStored(): Promise<AppConfig | null> {
  try {
    return parseConfig(JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? "null"));
  } catch {
    return null;
  }
}

async function fetchConfig(): Promise<AppConfig | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${SITE_URL}/.well-known/ephemeride-app.json`, { signal: controller.signal });
    const config = response.ok ? parseConfig(await response.json()) : null;
    if (config) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return config;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Configuration à utiliser pour ce lancement. Null : site injoignable au premier lancement. */
export async function loadConfig(): Promise<AppConfig | null> {
  const known = (await readStored()) ?? parseConfig(extra);
  const fresh = fetchConfig();
  return known ?? fresh;
}
