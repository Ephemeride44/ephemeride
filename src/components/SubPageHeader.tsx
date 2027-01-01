"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoLink } from "@/components/LogoLink";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SubPageHeaderProps {
  /** Largeur maximale, alignée sur le contenu de la page (ex. `max-w-3xl`). */
  className?: string;
}

/**
 * En-tête des pages secondaires : retour à l'agenda et logo. Reste collé en
 * haut de l'écran sur mobile.
 */
export const SubPageHeader = ({ className }: SubPageHeaderProps) => {
  const { theme } = useTheme();

  return (
    <header className="sticky top-0 z-30 px-4 py-2 backdrop-blur-md md:static md:px-8 md:py-4 dark:bg-ephemeride/95 light:bg-[#faf3ec]/95">
      <div className={cn("mx-auto flex items-center justify-between gap-3 md:justify-start", className)}>
        <Button asChild variant="ghost" size="sm" className="-ml-3 gap-2">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Retour à l'agenda
          </Link>
        </Button>
        <LogoLink
          src={theme === "light" ? "/images/ephemeride-logo-lite.png" : "/images/ephemeride-logo-dark.png"}
          className="h-8 w-auto object-contain"
        />
      </div>
    </header>
  );
};

export default SubPageHeader;
