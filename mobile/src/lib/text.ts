export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const plural = (count: number, word: string): string => `${count} ${word}${count > 1 ? "s" : ""}`;

/** Communes en majuscules, comme sur le site. */
export const formatCity = (city?: string | null): string => (city ?? "").trim().toUpperCase();

export const formatPrice = (price?: string | null): string => capitalize((price ?? "").trim());

/** Initiales, 2 lettres au plus. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Nom réduit à des lettres, chiffres et tirets. Mêmes règles que le site (src/lib/utils.ts). */
export const slugify = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const UUID_RE = /([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

/** Id d'un événement depuis l'adresse de sa page, "nom-de-l-evenement-<uuid>". */
export const idFromSlug = (slug?: string | null): string | null => slug?.match(UUID_RE)?.[1] ?? null;

/** Robustesse d'un mot de passe, de 0 à 4 (mêmes règles que le site). */
export function passwordScore(password: string): number {
  return [password.length >= 8, /[a-z]/.test(password) && /[A-Z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)]
    .filter(Boolean).length;
}
