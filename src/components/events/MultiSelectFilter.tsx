"use client";

import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface MultiSelectFilterProps {
  label: string;
  /** Texte affiché quand rien n'est coché. */
  allLabel: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onChange: (selected: string[]) => void;
  className?: string;
}

/** Liste à cocher, qui reste ouverte et garde le focus pendant les choix. */
const MultiSelectFilter = ({
  label,
  allLabel,
  options,
  selected,
  onChange,
  className,
}: MultiSelectFilterProps) => {
  const selectedLabels = options
    .filter(({ value }) => selected.includes(value))
    .map((option) => option.label);
  const summary = selectedLabels.join(", ") || allLabel;

  return (
    // Non modale : la page, filtrée en direct, reste visible et défilable.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`${label} : ${summary}`}
        className={cn(
          "flex h-10 items-center justify-between rounded-md border px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          className,
        )}
      >
        <span className="flex-1 truncate text-left">{summary}</span>
        {selectedLabels.length > 1 && (
          <span className="ml-2 shrink-0 rounded-sm bg-accent-violet px-1.5 text-xs font-semibold text-accent-violet-foreground">
            {selectedLabels.length}
          </span>
        )}
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </DropdownMenuTrigger>
      {/* Les gestes tactiles remonteraient au tiroir mobile, qui se fermerait. */}
      <DropdownMenuContent
        align="start"
        className="z-[70] max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-[--radix-dropdown-menu-trigger-width] overflow-y-auto"
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={selected.includes(option.value)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(
                checked
                  ? [...selected, option.value]
                  : selected.filter((value) => value !== option.value),
              )
            }
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default MultiSelectFilter;
