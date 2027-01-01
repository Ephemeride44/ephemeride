"use client";

import { useCategories } from "@/hooks/use-categories";
import { categoryNames } from "@/lib/categories";
import { cn } from "@/lib/utils";

/** Catégories d'un événement, sous forme de pilules. */
const CategoryBadges = ({ ids, className }: { ids?: string[] | null; className?: string }) => {
  const names = categoryNames(useCategories(), ids);

  return names.map((name) => (
    <span
      key={name}
      className={cn(
        "inline-flex items-center rounded-sm bg-accent-violet/25 font-medium text-[#1B263B] dark:text-[#faf3ec]",
        className,
      )}
    >
      {name}
    </span>
  ));
};

export default CategoryBadges;
