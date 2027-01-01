import { router } from "expo-router";
import { MailCheck } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Switch, View } from "react-native";

import { PasswordField } from "@/components/PasswordField";
import { goBack, Screen } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import { Button, Field, Txt } from "@/components/ui";
import { authErrorMessage } from "@/lib/authErrors";
import { SITE_URL } from "@/lib/config";
import { openSitePage } from "@/lib/links";
import { supabase } from "@/lib/supabase";
import { passwordScore } from "@/lib/text";
import { usePalette } from "@/lib/theme";

const MIN_PASSWORD = 6;

export default function SignUpScreen() {
  const palette = usePalette();
  const toast = useToast();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const signUp = async () => {
    setLoading(true);
    const first_name = firstName.trim();
    const last_name = lastName.trim();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { first_name, last_name, full_name: [first_name, last_name].filter(Boolean).join(" ") },
        emailRedirectTo: `${SITE_URL}/`,
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: "Échec de l'inscription", description: authErrorMessage(error), error: true });
    } else if (data.session) {
      toast({ title: "Compte créé", description: "Bienvenue sur Éphéméride !" });
      goBack();
    } else {
      setConfirming(true);
    }
  };

  if (confirming) {
    return (
      <Screen title="Confirmez votre e-mail">
        <View style={{ alignItems: "center", gap: 16, paddingVertical: 24 }}>
          <MailCheck size={48} color={palette.green} />
          <Txt style={{ textAlign: "center" }}>
            Un lien de confirmation a été envoyé à <Txt weight="bold">{email.trim()}</Txt>. Ouvrez-le pour activer votre compte, puis
            revenez vous connecter ici.
          </Txt>
        </View>
        <Button label="Aller à la connexion" onPress={() => router.replace("/connexion")} />
      </Screen>
    );
  }

  const ready = email.trim() && password.length >= MIN_PASSWORD && passwordScore(password) > 0 && accepted;

  return (
    <Screen title="Créer un compte" subtitle="Gardez vos événements en favoris, suivez des communes et des organisateur·ices.">
      <Field label="Prénom" autoComplete="given-name" value={firstName} onChangeText={setFirstName} />
      <Field label="Nom" autoComplete="family-name" value={lastName} onChangeText={setLastName} />
      <Field
        label="Adresse e-mail *"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <PasswordField label="Mot de passe *" isNew value={password} onChange={setPassword} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Switch
          accessibilityLabel="J'accepte les conditions d'utilisation et la politique de confidentialité"
          value={accepted}
          onValueChange={setAccepted}
          trackColor={{ true: palette.violet, false: palette.line }}
          thumbColor="#FFFFFF"
        />
        <Txt size={13} tone="muted" style={{ flex: 1 }}>
          J&apos;accepte les conditions d&apos;utilisation et la politique de confidentialité.
        </Txt>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        <LegalLink label="Lire les conditions" path="/conditions" />
        <LegalLink label="Lire la politique" path="/confidentialite" />
      </View>
      <Button label="Créer mon compte" loading={loading} disabled={!ready} onPress={() => void signUp()} />
      <Button label="J'ai déjà un compte" variant="ghost" onPress={() => router.replace("/connexion")} />
    </Screen>
  );
}

const LegalLink = ({ label, path }: { label: string; path: string }) => (
  <Pressable accessibilityRole="link" hitSlop={8} onPress={() => void openSitePage(path)}>
    <Txt size={13} style={{ textDecorationLine: "underline" }}>
      {label}
    </Txt>
  </Pressable>
);
