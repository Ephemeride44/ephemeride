import { AlertSettings } from "@/components/AlertSettings";
import { goBack, Screen } from "@/components/Screen";
import { Button } from "@/components/ui";
import { useSession } from "@/lib/session";

/** Première connexion : choix des communes et des organisateur·ices à suivre. */
export default function WelcomeScreen() {
  const firstName = useSession().user?.user_metadata?.first_name;
  return (
    <Screen
      title={firstName ? `Bienvenue, ${firstName} !` : "Bienvenue !"}
      subtitle="Choisissez ce dont vous voulez être prévenu·e. Vous pourrez tout changer plus tard dans votre compte."
    >
      <AlertSettings allOrganizers />
      <Button label="Terminer" onPress={goBack} />
    </Screen>
  );
}
