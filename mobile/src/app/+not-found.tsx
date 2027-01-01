import { router } from "expo-router";

import { Screen } from "@/components/Screen";
import { Button, Notice } from "@/components/ui";

export default function NotFoundScreen() {
  return (
    <Screen title="Page introuvable">
      <Notice text="Cette page n'existe pas dans l'application." />
      <Button label="Retour à l'agenda" onPress={() => router.replace("/")} />
    </Screen>
  );
}
