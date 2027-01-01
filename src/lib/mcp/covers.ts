import "server-only";
import { createHash, randomUUID } from "node:crypto";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { strictInput } from "@/lib/mcp/input";

const BUCKET = "event-assets";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const PUBLIC_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`;
/** Fichiers envoyés par create_cover_upload, à compresser avant usage. */
const UPLOAD_PREFIX = "covers/upload_";

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PIXELS = 60_000_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;
const CONCURRENCY = 3;
export const MAX_COVERS_PER_CALL = 10;

const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
} as const;

export const createCoverUploadSchema = strictInput({
  content_type: z
    .enum(Object.keys(EXTENSIONS) as [keyof typeof EXTENSIONS, ...Array<keyof typeof EXTENSIONS>])
    .describe("Type du fichier image"),
});

/**
 * Adresses que le serveur ne doit jamais appeler pour le compte d'un agent :
 * réseau local, métadonnées du cloud, plages réservées (protection SSRF).
 */
const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}

/** En IPv6, seule la plage publique 2000::/3 est admise, hors tunnels vers IPv4. */
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
for (const [net, prefix] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]] as const) {
  blockedV6.addSubnet(net, prefix, "ipv6");
}

function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) return !blocked.check(address, "ipv4");
  return publicV6.check(address, "ipv6") && !blockedV6.check(address, "ipv6");
}

/** Contrôle l'adresse réellement utilisée, ce qui couvre aussi le DNS rebinding. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (addresses.length === 0 || !addresses.every(({ address }) => isPublicAddress(address))) {
      return callback(new Error("adresse non autorisée"), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

function download(url: URL, signal: AbortSignal, redirects = 0): Promise<Buffer> {
  const trusted = url.href.startsWith(PUBLIC_PREFIX);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return Promise.reject(new Error("lien http(s) attendu"));
  }
  if (!trusted && ((isIP(host) && !isPublicAddress(host)) || url.port)) {
    return Promise.reject(new Error("adresse non autorisée"));
  }

  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.get(
      url,
      {
        signal,
        headers: { accept: "image/*", "user-agent": "Mozilla/5.0 (compatible; Ephemeride/1.0)" },
        ...(trusted ? {} : { lookup: publicLookup }),
      },
      (response) => {
        const { statusCode = 0, headers } = response;
        if (statusCode >= 300 && statusCode < 400 && headers.location) {
          response.destroy();
          if (redirects >= MAX_REDIRECTS) return reject(new Error("trop de redirections"));
          if (!URL.canParse(headers.location, url)) return reject(new Error("redirection invalide"));
          return resolve(download(new URL(headers.location, url), signal, redirects + 1));
        }
        if (statusCode !== 200) {
          response.destroy();
          return reject(new Error(`le lien répond ${statusCode}`));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) return response.destroy(new Error("image de plus de 15 Mo"));
          chunks.push(chunk);
        });
        response.on("end", () => resolve(Buffer.concat(chunks)));
        response.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}

/** Reconnaît le format au contenu : ni le type annoncé ni l'extension ne font foi. */
function isSupportedImage(data: Buffer): boolean {
  const ascii = (start: number, end: number) => data.toString("latin1", start, end);
  return (
    data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
    ascii(0, 8) === "\x89PNG\r\n\x1a\n" ||
    ascii(0, 4) === "GIF8" ||
    (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") ||
    (ascii(4, 8) === "ftyp" && /avi[fs]/.test(ascii(8, 32)))
  );
}

/** Mêmes réglages que `compressImage` côté navigateur. Retire aussi les métadonnées EXIF. */
async function compress(data: Buffer): Promise<Buffer> {
  if (!isSupportedImage(data)) {
    throw new Error("ce n'est pas une image JPEG, PNG, WebP, GIF ou AVIF");
  }
  try {
    return await sharp(data, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new Error("image illisible ou trop grande");
  }
}

/**
 * Copie une image dans le stockage du site et renvoie son adresse publique. Une
 * affiche déjà hébergée par le site est reprise telle quelle.
 */
export async function importCover(
  supabase: SupabaseClient<Database>,
  source: string,
): Promise<string> {
  const url = new URL(source);
  if (url.href.startsWith(PUBLIC_PREFIX)) {
    const path = url.href.slice(PUBLIC_PREFIX.length);
    if (!path.startsWith(UPLOAD_PREFIX)) return url.href;
  }

  let image: Buffer;
  try {
    image = await compress(await download(url, AbortSignal.timeout(TIMEOUT_MS)));
  } catch (error) {
    const { name, message } = error as Error;
    const reason = name === "AbortError" || name === "TimeoutError" ? "délai dépassé" : message;
    throw new Error(`Affiche non importée : ${reason}.`);
  }

  // Nom tiré du contenu : réimporter la même affiche ne crée pas de copie.
  const hash = createHash("sha256").update(image).digest("hex").slice(0, 32);
  const path = `covers/mcp_${hash}.webp`;
  const bucket = supabase.storage.from(BUCKET);
  const { error } = await bucket.upload(path, image, { contentType: "image/webp" });
  const exists = error && "statusCode" in error && String(error.statusCode) === "409";
  if (error && !exists) throw new Error(`Affiche non enregistrée : ${error.message}.`);
  return bucket.getPublicUrl(path).data.publicUrl;
}

export type CoverResult = { url: string } | { error: string };

/** Importe les affiches d'un lot, une seule fois par lien. */
export async function importCovers(
  supabase: SupabaseClient<Database>,
  sources: Array<string | undefined>,
): Promise<Map<string, CoverResult>> {
  const queue = [...new Set(sources.filter((source): source is string => !!source))];
  const results = new Map<string, CoverResult>();
  const worker = async () => {
    for (let source = queue.shift(); source; source = queue.shift()) {
      try {
        results.set(source, { url: await importCover(supabase, source) });
      } catch (error) {
        results.set(source, { error: (error as Error).message });
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return results;
}

/** Prépare l'envoi direct d'un fichier vers le stockage, sans passer par le MCP. */
export async function createCoverUpload(
  supabase: SupabaseClient<Database>,
  input: z.infer<typeof createCoverUploadSchema>,
) {
  const path = `${UPLOAD_PREFIX}${randomUUID()}.${EXTENSIONS[input.content_type]}`;
  const bucket = supabase.storage.from(BUCKET);
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error) throw new Error(`Envoi impossible : ${error.message}`);
  return {
    upload_command: `curl --fail -X PUT -H 'content-type: ${input.content_type}' --data-binary @FICHIER '${data.signedUrl}'`,
    cover_image: bucket.getPublicUrl(path).data.publicUrl,
    next_step:
      "Remplacer FICHIER par le chemin de l'image et lancer la commande, puis passer cover_image à l'outil qui crée ou modifie l'événement.",
  };
}
