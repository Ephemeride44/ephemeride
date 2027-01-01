"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface BackToTopProps {
  /** Ajustement de position, par exemple au-dessus d'une barre fixe. */
  className?: string;
}

/** Bouton flottant rond, affiché après 300 px de défilement. */
const BackToTop = ({ className }: BackToTopProps) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setIsVisible(window.scrollY > 300);
    // La page peut s'ouvrir déjà défilée (retour navigateur, rechargement).
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  if (!isVisible) return null;

  return (
    <Button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed bottom-6 right-4 z-30 h-12 w-12 rounded-full bg-accent-peach p-0 text-accent-peach-foreground shadow-lg transition-all duration-300 hover:scale-110 hover:bg-accent-peach-hover md:bottom-8 md:right-8",
        className,
      )}
      size="icon"
      aria-label="Retour vers le haut"
    >
      <ArrowUp className="h-5 w-5" />
    </Button>
  );
};

export default BackToTop;
