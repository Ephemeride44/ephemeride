import { Redirect, Stack } from "expo-router";

import { useSession } from "@/lib/session";
import { usePalette } from "@/lib/theme";

/** Pages réservées aux personnes connectées. */
export default function AccountLayout() {
  const palette = usePalette();
  const { user, loading } = useSession();
  if (loading) return null;
  if (!user) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }} />;
}
