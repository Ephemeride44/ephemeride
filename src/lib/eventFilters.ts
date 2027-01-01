/**
 * Système de filtres générique et extensible pour la liste d'événements.
 *
 * Les filtres sont appliqués dans le navigateur, sur les événements chargés, et
 * leur état est porté par l'**URL** (query params), afin d'être partageables et
 * compatibles avec la navigation arrière/avant.
 *
 * Pour ajouter un nouveau filtre (ville, public, prix, etc.), il suffit
 * d'ajouter une `FilterDefinition` dans `eventFilterDefinitions` : l'UI
 * (EventFilters), la lecture/écriture dans l'URL, le chargement des options et
 * l'application sur la requête s'adaptent automatiquement.
 */

import { formatDepartment } from "@/lib/departments";

/** Valeur sentinelle représentant « aucun filtre » (tout afficher). */
export const ALL_VALUE = "__all__";

/**
 * État des filtres : une valeur par clé de filtre. Les choix d'un filtre
 * multiple sont séparés par des virgules, comme dans l'URL.
 */
export type FilterValues = Record<string, string>;

export interface FilterDefinition {
  /** Clé unique du filtre (utilisée dans l'état ET comme nom de query param). */
  key: string;
  /** Colonne de `events` à filtrer, tableau ou valeur simple. */
  column: string;
  /** Libellé affiché au-dessus du contrôle. */
  label: string;
  /** Libellé de l'option « tout » (ex : « Tous les départements »). */
  allLabel: string;
  /** Plusieurs valeurs possibles : un événement qui en a au moins une est gardé. */
  multiple?: boolean;
  /** Met en forme l'affichage d'une option (par défaut : la valeur brute). */
  formatOption?: (value: string) => string;
  /** Ordonne les options (par défaut : ordre alphanumérique français). */
  compareOptions?: (a: string, b: string) => number;
}

/** Liste des filtres disponibles. Ajouter un filtre = ajouter une entrée ici. */
export const eventFilterDefinitions: FilterDefinition[] = [
  {
    // Options (slugs), libellés et ordre viennent de la table `categories`.
    key: "category",
    column: "category_ids",
    label: "Catégorie",
    allLabel: "Toutes les catégories",
    multiple: true,
  },
  {
    key: "department",
    column: "location_department",
    label: "Département",
    allLabel: "Tous les départements",
    formatOption: (value) => formatDepartment(value),
    compareOptions: (a, b) => a.localeCompare(b, "fr", { numeric: true }),
  },
  // Le filtre par commune est désactivé tant que les valeurs `location_city`
  // ne sont pas normalisées (saisie libre → doublons/casse). À réactiver une
  // fois les communes nettoyées.
];

/** Choix d'un filtre multiple, sous forme de liste. */
export const splitFilterValue = (value?: string): string[] =>
  !value || value === ALL_VALUE ? [] : value.split(",").filter(Boolean);

/** Opération inverse de `splitFilterValue`. */
export const joinFilterValue = (values: string[]): string => values.join(",") || ALL_VALUE;

/** Tri par défaut des options d'un filtre. */
export const sortFilterOptions = (
  definition: FilterDefinition,
  options: string[],
): string[] => {
  const compare =
    definition.compareOptions ?? ((a, b) => a.localeCompare(b, "fr"));
  return [...options].sort(compare);
};

/** Lit les valeurs de filtre depuis les query params de l'URL. */
export const readFilterValues = (
  params: URLSearchParams,
  definitions: FilterDefinition[] = eventFilterDefinitions,
): FilterValues =>
  definitions.reduce<FilterValues>((acc, def) => {
    acc[def.key] = params.get(def.key) ?? ALL_VALUE;
    return acc;
  }, {});

/**
 * Reporte les valeurs de filtre dans un objet de query params.
 * Les filtres inactifs (« tout ») sont retirés de l'URL pour la garder propre.
 */
export const writeFilterParams = (
  values: FilterValues,
  definitions: FilterDefinition[] = eventFilterDefinitions,
): Record<string, string> =>
  definitions.reduce<Record<string, string>>((acc, def) => {
    const value = values[def.key];
    if (value && value !== ALL_VALUE) {
      acc[def.key] = value;
    }
    return acc;
  }, {});

/**
 * Applique les filtres actifs à une liste d'événements DÉJÀ chargée (côté client).
 * Utilisé sur la home en ISR : les événements sont récupérés côté serveur puis
 * filtrés dans le navigateur sans nouvelle requête (filtrage instantané).
 */
export const applyFiltersToEvents = <T extends Record<string, unknown>>(
  events: T[],
  values: FilterValues,
  definitions: FilterDefinition[] = eventFilterDefinitions,
): T[] =>
  events.filter((event) =>
    definitions.every((def) => {
      const selected = values[def.key];
      if (!selected || selected === ALL_VALUE) return true;
      const value = event[def.column];
      const accepted = def.multiple ? splitFilterValue(selected) : [selected];
      return (Array.isArray(value) ? value : [value ?? ""]).some((v) =>
        accepted.includes(String(v)),
      );
    }),
  );

/** Indique si au moins un filtre est actif (différent de « tout »). */
export const hasActiveFilters = (values: FilterValues): boolean =>
  Object.values(values).some((v) => v && v !== ALL_VALUE);
