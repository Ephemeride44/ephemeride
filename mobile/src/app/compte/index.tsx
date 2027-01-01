import { router, type Href } from "expo-router";
import { Bell, Bookmark, ChevronRight, LogOut, Megaphone, User, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { Screen } from "@/components/Screen";
import { Avatar, Button, Card, Txt } from "@/components/ui";
import { APP_VERSION } from "@/lib/config";
import { avatarUrl, displayName, useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { usePalette } from "@/lib/theme";

const LINKS: { href: Href; label: string; icon: LucideIcon }[] = [
  { href: "/compte/profil", label: "Mon profil", icon: User },
  { href: "/compte/favoris", label: "Mes favoris", icon: Bookmark },
  { href: "/compte/alertes", label: "Alertes", icon: Bell },
  { href: "/compte/organisateurs", label: "Organisateur·ices suivis", icon: Megaphone },
];

export default function AccountScreen() {
  const palette = usePalette();
  const { user } = useSession();
  return (
    <Screen title="Mon compte">
      <View style={styles.profile}>
        <Avatar name={displayName(user)} uri={avatarUrl(user)} size={60} />
        <View style={{ flex: 1 }}>
          <Txt weight="bold" size={18}>
            {displayName(user)}
          </Txt>
          <Txt size={13} tone="muted" numberOfLines={1}>
            {user?.email}
          </Txt>
        </View>
      </View>
      <Card>
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Pressable
            key={label}
            accessibilityRole="link"
            onPress={() => router.push(href)}
            style={({ pressed }) => [styles.link, pressed && { backgroundColor: palette.soft }]}
          >
            <Icon size={20} color={palette.muted} />
            <Txt weight="semibold" style={{ flex: 1 }}>
              {label}
            </Txt>
            <ChevronRight size={18} color={palette.muted} />
          </Pressable>
        ))}
      </Card>
      {/* `local` : les autres appareils restent connectés. */}
      <Button label="Se déconnecter" icon={LogOut} variant="outline" onPress={() => void supabase.auth.signOut({ scope: "local" })} />
      <Txt size={12} tone="muted" style={{ textAlign: "center" }}>
        Version {APP_VERSION}
      </Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 14 },
  link: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56, paddingHorizontal: 16 },
});
