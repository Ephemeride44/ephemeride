"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { OAuthAuthorizationDetails } from "@supabase/supabase-js";
import { useAuthDialog } from "@/components/account/AuthDialogProvider";
import { LogoLink } from "@/components/LogoLink";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

/**
 * Consentement OAuth : Supabase Auth envoie ici la personne qui connecte une
 * application (Claude, par exemple) à son compte Éphéméride.
 */
export default function ConsentClient() {
  const authorizationId = useSearchParams().get("authorization_id");
  const { user, isLoading, signOut } = useAuth();
  const { openAuthDialog } = useAuthDialog();
  const { theme } = useTheme();
  const userId = user?.id as string | undefined;

  const [details, setDetails] = useState<OAuthAuthorizationDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDeciding, setIsDeciding] = useState(false);

  useEffect(() => {
    if (!authorizationId || !userId) return;
    let isCurrent = true;
    setDetails(null);
    setError(null);
    supabase.auth.oauth.getAuthorizationDetails(authorizationId).then(({ data, error }) => {
      if (!isCurrent) return;
      if (error) setError(error.message);
      // Application déjà autorisée : Supabase donne directement le retour.
      else if ("redirect_url" in data) window.location.assign(data.redirect_url);
      else setDetails(data);
    });
    return () => {
      isCurrent = false;
    };
  }, [authorizationId, userId]);

  const decide = async (approve: boolean) => {
    if (!authorizationId) return;
    setIsDeciding(true);
    // En cas de succès, supabase-js redirige lui-même vers l'application.
    const { error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorizationId)
      : await supabase.auth.oauth.denyAuthorization(authorizationId);
    if (error) {
      setError(error.message);
      setIsDeciding(false);
    }
  };

  const renderBody = () => {
    if (!authorizationId) {
      return <p className="text-sm">Ce lien est incomplet. Relancez la connexion depuis l'application.</p>;
    }
    if (isLoading) return <p className="text-sm text-muted-foreground">Chargement…</p>;
    if (!userId) {
      return (
        <>
          <p className="text-sm">Connectez-vous à votre compte Éphéméride pour continuer.</p>
          <Button className="mt-6 w-full" onClick={openAuthDialog}>
            Se connecter
          </Button>
        </>
      );
    }
    if (error) {
      return (
        <p role="alert" className="text-sm">
          La demande n'a pas abouti : {error}. Relancez la connexion depuis l'application.
        </p>
      );
    }
    if (!details) return <p className="text-sm text-muted-foreground">Chargement…</p>;

    return (
      <>
        <p className="text-sm">
          <strong>{details.client.name}</strong> demande l'accès à votre compte Éphéméride{" "}
          <strong>{details.user.email}</strong>.
        </p>
        <p className="mt-4 text-sm">
          L'application pourra agir en votre nom, avec tous vos droits. Si vous administrez l'agenda,
          elle pourra publier, modifier, valider et refuser des événements.
        </p>
        <p className="mt-4 break-all text-sm text-muted-foreground">
          Vous serez renvoyé·e vers {details.redirect_uri}. N'autorisez que si vous venez de lancer
          cette connexion.
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant="outline" className="flex-1" disabled={isDeciding} onClick={() => decide(false)}>
            Refuser
          </Button>
          <Button className="flex-1" disabled={isDeciding} onClick={() => decide(true)}>
            Autoriser
          </Button>
        </div>
        <button
          type="button"
          className="mt-4 text-sm text-muted-foreground hover:text-foreground hover:underline"
          onClick={() => void signOut()}
        >
          Utiliser un autre compte
        </button>
      </>
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <LogoLink
            src={theme === "light" ? "/images/ephemeride-logo-lite.png" : "/images/ephemeride-logo-dark.png"}
            className="h-16 w-auto object-contain"
          />
        </div>
        <h1 className="mb-4 text-2xl font-bold">Autoriser une application</h1>
        {renderBody()}
      </div>
    </main>
  );
}
