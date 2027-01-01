"use client";

import { Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import { useCategories } from "@/hooks/use-categories";
import { cn } from "@/lib/utils";

interface CategoryPickerProps {
  /** Ids des catégories choisies. */
  value: string[];
  onChange: (ids: string[]) => void;
  theme?: "light" | "dark";
}

/** Choix d'une ou plusieurs catégories, en un clic chacune. */
const CategoryPicker = ({ value, onChange, theme = "dark" }: CategoryPickerProps) => {
  const categories = useCategories();
  if (categories.length === 0) return null;

  const isLight = theme === "light";

  return (
    <div role="group" aria-labelledby="categories-label" className="space-y-2">
      <Label id="categories-label" className={isLight ? "text-[#1B263B]" : "text-white"}>
        Catégories (une ou plusieurs)
      </Label>
      <div className="flex flex-wrap gap-2">
        {categories.map(({ id, name }) => {
          const selected = value.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? value.filter((v) => v !== id) : [...value, id])}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors",
                selected
                  ? "border-transparent bg-accent-violet font-semibold text-accent-violet-foreground"
                  : isLight
                    ? "border-[#f3e0c7] bg-white text-[#1B263B] hover:bg-[#ffe2b0]"
                    : "border-white/20 bg-white/10 text-white hover:bg-white/20",
              )}
            >
              {selected && <Check className="h-3.5 w-3.5" />}
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CategoryPicker;
