import { router } from "expo-router";
import { useState } from "react";

import { PasswordField } from "@/components/PasswordField";
import { goBack, Screen } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import { Button, Field } from "@/components/ui";
import { SITE_URL } from "@/lib/config";
import { authErrorMessage } from "@/lib/authErrors";
import { supabase } from "@/lib/supabase";

export default function SignInScreen() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      toast({ title: "Échec de connexion", description: authErrorMessage(error), error: true });
      return;
    }
    toast({ title: "Connexion réussie", description: "Bon retour !" });
    goBack();
  };

  const resetPassword = async () => {
    if (!email.trim()) {
      toast({ title: "E-mail requis", description: "Saisissez votre adresse e-mail pour recevoir un lien.", error: true });
      return;
    }
    // Le lien reçu ouvre la page du site, où se choisit le nouveau mot de passe.
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${SITE_URL}/reset-password` });
    toast(
      error
        ? { title: "Erreur", description: authErrorMessage(error), error: true }
        : { title: "E-mail envoyé", description: "Un lien de réinitialisation vous a été envoyé." },
    );
  };

  return (
    <Screen title="Se connecter" subtitle="Connectez-vous pour retrouver vos favoris et être prévenu de leurs changements.">
      <Field
        label="Adresse e-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <PasswordField label="Mot de passe" value={password} onChange={setPassword} />
      <Button label="Se connecter" loading={loading} disabled={!email.trim() || !password} onPress={() => void signIn()} />
      <Button label="Mot de passe oublié ?" variant="ghost" onPress={() => void resetPassword()} />
      <Button label="Créer un compte" variant="outline" onPress={() => router.replace("/inscription")} />
    </Screen>
  );
}
