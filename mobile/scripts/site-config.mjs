#!/usr/bin/env node
/**
 * Lit la configuration publique du site et l'écrit au format `CLÉ=valeur`, pour
 * l'embarquer dans l'app à la construction (app.config.ts) :
 *
 *   node scripts/site-config.mjs >> "$GITHUB_ENV"
 *
 * Elle vient de `/.well-known/ephemeride-app.json`. Tant que le site en ligne ne
 * publie pas ce fichier, on la retrouve dans le JavaScript du site, qui contient
 * les deux mêmes valeurs publiques.
 */
import { pathToFileURL } from "node:url";

/** Adresse et clé anonyme passées à `createClient` dans un script compilé. */
export function findCredentials(script) {
  const match = /["'`](https?:\/\/[^"'`\s]+)["'`]\s*,\s*(?:[\w$]+\s*=\s*)?["'`]((?:eyJ[\w-]+\.[\w-]+\.[\w-]+)|(?:sb_publishable_[\w-]+))["'`]/.exec(script);
  return match && { supabaseUrl: match[1], supabaseAnonKey: match[2] };
}

const get = (url) => fetch(url, { signal: AbortSignal.timeout(20_000) });

async function published(site) {
  const response = await get(`${site}/.well-known/ephemeride-app.json`);
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

async function embedded(site) {
  const page = await (await get(`${site}/`)).text();
  const scripts = [...new Set(page.match(/\/_next\/static\/[^"'\\\s]+?\.js/g) ?? [])];
  for (const path of scripts) {
    const found = findCredentials(await (await get(site + path)).text());
    if (found) return { ...found, departments: [] };
  }
  return null;
}

async function main() {
  const site = (process.env.EPHEMERIDE_SITE_URL || "https://ephemeride.link").replace(/\/+$/, "");
  const config = (await published(site)) ?? (await embedded(site));
  if (!config?.supabaseUrl || !config.supabaseAnonKey) {
    throw new Error(`Aucune configuration trouvée sur ${site}`);
  }
  const values = {
    EPHEMERIDE_SUPABASE_URL: config.supabaseUrl,
    EPHEMERIDE_SUPABASE_ANON_KEY: config.supabaseAnonKey,
    EPHEMERIDE_DEPARTMENTS: (config.departments ?? []).join(","),
  };
  for (const [key, value] of Object.entries(values)) {
    // Une valeur sur plusieurs lignes ajouterait d'autres variables à la CI.
    if (/[\r\n]/.test(value)) throw new Error(`Valeur inattendue pour ${key}`);
    console.log(`${key}=${value}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
