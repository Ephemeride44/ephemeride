import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque/800ExtraBold";
import { Manrope_400Regular } from "@expo-google-fonts/manrope/400Regular";
import { Manrope_600SemiBold } from "@expo-google-fonts/manrope/600SemiBold";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";

export const fontAssets = {
  Manrope_400Regular,
  Manrope_600SemiBold,
  Manrope_700Bold,
  BricolageGrotesque_800ExtraBold,
};

export const fonts = {
  regular: "Manrope_400Regular",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  /** Titres de mois et numéros du calendrier. */
  display: "BricolageGrotesque_800ExtraBold",
} as const;
