import { FollowedOrganizers } from "@/components/FollowedOrganizers";
import { Screen } from "@/components/Screen";

export default function FollowedOrganizersScreen() {
  return (
    <Screen title="Organisateur·ices" subtitle="Abonnez-vous pour être prévenu de leurs annonces.">
      <FollowedOrganizers />
    </Screen>
  );
}
