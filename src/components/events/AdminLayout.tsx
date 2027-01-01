"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useTheme } from "@/components/ThemeProvider";
import { ThemeToggle } from "../ThemeToggle";

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const router = useRouter();
  const { theme } = useTheme();

  return (
  <div className="min-h-screen flex flex-col dark:bg-ephemeride light:bg-[#faf3ec]">
    <header className="py-4 px-4 md:px-8 border-b border-white/10">
      <div className="container mx-auto">
        <div className="flex justify-between items-center">
          <Link href="/">
            <img
              src={theme === 'light' ? '/images/ephemeride-logo-lite.png' : '/images/ephemeride-logo-dark.png'}
              alt="Ephemeride" 
              className="h-20"
            />
          </Link>
          <div className="flex items-center gap-4">
            <Button
              asChild
              variant="outline"
              className={
                theme === 'light'
                  ? 'bg-[#fff7e6] text-[#1B263B] border-[#f3e0c7] hover:bg-[#ffe2b0] hover:text-[#1B263B] shadow-sm rounded-none transition'
                  : 'text-white border-white/20 hover:bg-white/10 rounded-none transition'
              }
            >
              <Link href="/">Voir le site</Link>
            </Button>

            <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="outline-none focus:ring-2 focus:ring-ring rounded-none">
                    <ThemeToggle />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Changer le thème
                </TooltipContent>
              </Tooltip>
            <Button
              asChild
              variant="outline"
              className={
                theme === 'light'
                  ? 'bg-[#fff7e6] text-[#1B263B] border-[#f3e0c7] hover:bg-[#ffe2b0] hover:text-[#1B263B] shadow-sm rounded-none p-2 transition'
                  : 'text-white border-white/20 hover:bg-white/10 rounded-none p-2 transition'
              }
              title="Paramètres du site"
            >
              <Link href="/admin/settings">
                <Settings className="w-6 h-6" />
              </Link>
            </Button>
            <Button
              variant="outline"
              className={
                theme === 'light'
                  ? 'bg-[#fff7e6] text-[#1B263B] border-[#f3e0c7] hover:bg-[#ffe2b0] hover:text-[#1B263B] shadow-sm rounded-none transition'
                  : 'text-white border-white/20 hover:bg-white/10 rounded-none transition'
              }
              onClick={() => {
                supabase.auth.signOut();
                router.push("/admin");
              }}
            >
              Déconnexion
            </Button>
          </div>
        </div>
      </div>
    </header>
    <main className="flex-1 container mx-auto px-4 md:px-8 py-8">
      {children}
    </main>
  </div>
  );
};

export default AdminLayout;
