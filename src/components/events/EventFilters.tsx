"use client";

import MultiSelectFilter from "@/components/events/MultiSelectFilter";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_VALUE,
  eventFilterDefinitions,
  hasActiveFilters,
  joinFilterValue,
  splitFilterValue,
  type FilterDefinition,
  type FilterValues,
} from "@/lib/eventFilters";
import { X } from "lucide-react";

interface EventFiltersProps {
  /** Options disponibles par filtre (clé de filtre → valeurs), chargées en amont. */
  options: Record<string, string[]>;
  /** Libellés des options dont la valeur n'est pas lisible (clé de filtre → valeur → libellé). */
  optionLabels?: Record<string, Record<string, string>>;
  /** Valeurs de filtre courantes. */
  values: FilterValues;
  /** Appelé à chaque modification d'un filtre. */
  onChange: (values: FilterValues) => void;
  /** Réinitialise tous les filtres. */
  onReset: () => void;
  /** Liste des filtres à afficher (par défaut : tous les filtres connus). */
  definitions?: FilterDefinition[];
}

const EventFilters = ({
  options,
  optionLabels,
  values,
  onChange,
  onReset,
  definitions = eventFilterDefinitions,
}: EventFiltersProps) => {
  // On ne propose un filtre que s'il existe au moins deux valeurs distinctes :
  // filtrer sur une unique valeur n'aurait aucun intérêt. Une seule suffit pour
  // un filtre multiple, car des événements peuvent n'en avoir aucune.
  const filters = definitions
    .map((definition) => ({
      definition,
      values: options[definition.key] ?? [],
    }))
    .filter(({ definition, values: opts }) => opts.length >= (definition.multiple ? 1 : 2));

  if (filters.length === 0) return null;

  const optionLabel = (definition: FilterDefinition, option: string) =>
    optionLabels?.[definition.key]?.[option] ?? definition.formatOption?.(option) ?? option;

  // Pilule arrondie cohérente avec le redesign (cf. maquette).
  // Style piloté par les variantes Tailwind `dark:` (classe posée sur <html>
  // avant le paint) plutôt que par la valeur JS du thème, afin d'éviter le
  // flash « select blanc » au chargement avant le montage du composant.
  const triggerClass =
    "rounded-md border-[#f3e0c7] bg-white text-[#1B263B] hover:bg-[#fff7e6] dark:border-white/15 dark:bg-white/10 dark:text-[#faf3ec] dark:hover:bg-white/15";
  const labelClass = "text-[#1B263B] dark:text-[#faf3ec]";

  return (
    <div className="mb-10 flex flex-wrap items-end gap-4">
      {filters.map(({ definition, values: opts }) => (
        <div key={definition.key} className="flex flex-col gap-1.5">
          <span className={`text-sm font-medium ${labelClass}`}>
            {definition.label}
          </span>
          {definition.multiple ? (
            <MultiSelectFilter
              label={definition.label}
              allLabel={definition.allLabel}
              options={opts.map((value) => ({ value, label: optionLabel(definition, value) }))}
              selected={splitFilterValue(values[definition.key])}
              onChange={(selected) =>
                onChange({ ...values, [definition.key]: joinFilterValue(selected) })
              }
              className={`w-[240px] transition-colors ${triggerClass}`}
            />
          ) : (
            <Select
              value={values[definition.key] ?? ALL_VALUE}
              onValueChange={(value) =>
                onChange({ ...values, [definition.key]: value })
              }
            >
              <SelectTrigger className={`w-[240px] transition-colors ${triggerClass}`}>
                <SelectValue placeholder={definition.allLabel} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>{definition.allLabel}</SelectItem>
                {opts.map((option) => (
                  <SelectItem key={option} value={option}>
                    {optionLabel(definition, option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      ))}

      {hasActiveFilters(values) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className={`gap-1 rounded-md ${labelClass}`}
        >
          <X className="h-4 w-4" />
          Réinitialiser
        </Button>
      )}
    </div>
  );
};

export default EventFilters;