import { AlertSettings } from "@/components/AlertSettings";
import { Screen } from "@/components/Screen";

export default function AlertsScreen() {
  return (
    <Screen
      title="Alertes"
      subtitle="Les alertes arrivent dans les notifications de l'application, et par e-mail si vous n'avez pas activé celles du site sur un navigateur."
    >
      <AlertSettings />
    </Screen>
  );
}
