import { useState } from "react";
import { Alert, View } from "react-native";

import { Chips } from "@/components/Chips";
import { PasswordField } from "@/components/PasswordField";
import { Screen } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import { Avatar, Button, Card, Field, Txt } from "@/components/ui";
import { authErrorMessage } from "@/lib/authErrors";
import { pickImage, storagePath, uploadImage } from "@/lib/image";
import { avatarUrl, displayName, useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { useTheme, type ThemePreference } from "@/lib/theme";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Automatique" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
];

export default function ProfileScreen() {
  const { preference, setPreference } = useTheme();
  return (
    <Screen title="Mon profil">
      <Identity />
      <Card style={{ padding: 16, gap: 12 }}>
        <Txt weight="bold">Apparence</Txt>
        <Chips label="Apparence" options={THEMES} selected={[preference]} onToggle={setPreference} />
      </Card>
      <Password />
      <DeleteAccount />
    </Screen>
  );
}

function Identity() {
  const toast = useToast();
  const { user } = useSession();
  const [firstName, setFirstName] = useState<string>(user?.user_metadata.first_name ?? "");
  const [lastName, setLastName] = useState<string>(user?.user_metadata.last_name ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const avatar = avatarUrl(user);

  const save = async () => {
    setSaving(true);
    const first_name = firstName.trim();
    const last_name = lastName.trim();
    const { error } = await supabase.auth.updateUser({
      data: { first_name, last_name, full_name: [first_name, last_name].filter(Boolean).join(" ") },
    });
    setSaving(false);
    toast(error ? { title: "Erreur", description: authErrorMessage(error), error: true } : { title: "Profil enregistré" });
  };

  /** Remplace la photo, ou la retire si `next` est vide, puis supprime l'ancien fichier. */
  const replaceAvatar = async (next: string | null) => {
    const { error } = await supabase.auth.updateUser({ data: { avatar_url: next } });
    if (error) throw error;
    const old = avatar && storagePath(avatar, "avatars");
    if (old) await supabase.storage.from("avatars").remove([old]);
  };

  const changeAvatar = async (choose: () => Promise<string | null | undefined>) => {
    setUploading(true);
    try {
      const next = await choose();
      if (next !== undefined) await replaceAvatar(next);
    } catch (error) {
      toast({ title: "Photo non modifiée", description: (error as Error).message, error: true });
    } finally {
      setUploading(false);
    }
  };

  const upload = () =>
    changeAvatar(async () => {
      const image = await pickImage({ square: true });
      return image ? uploadImage(image, "avatars", user!.id, 512) : undefined;
    });

  return (
    <Card style={{ padding: 16, gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <Avatar name={displayName(user)} uri={avatar} size={68} />
        <View style={{ flex: 1, gap: 8 }}>
          <Button label={avatar ? "Changer la photo" : "Ajouter une photo"} variant="outline" small loading={uploading} onPress={() => void upload()} />
          {avatar && <Button label="Retirer" variant="ghost" small disabled={uploading} onPress={() => void changeAvatar(async () => null)} />}
        </View>
      </View>
      <Field label="Prénom" autoComplete="given-name" value={firstName} onChangeText={setFirstName} />
      <Field label="Nom" autoComplete="family-name" value={lastName} onChangeText={setLastName} />
      <Field label="Adresse e-mail" value={user?.email ?? ""} editable={false} />
      <Button label="Enregistrer" loading={saving} onPress={() => void save()} />
    </Card>
  );
}

function Password() {
  const toast = useToast();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const { error: wrongPassword } = await supabase.auth.signInWithPassword({ email: user?.email ?? "", password: current });
    const error = wrongPassword ?? (await supabase.auth.updateUser({ password: next })).error;
    setSaving(false);
    if (error) {
      const description = error.code === "invalid_credentials" ? "Le mot de passe actuel est incorrect." : authErrorMessage(error);
      toast({ title: "Mot de passe non modifié", description, error: true });
      return;
    }
    toast({ title: "Mot de passe modifié" });
    setOpen(false);
    setCurrent("");
    setNext("");
  };

  return (
    <Card style={{ padding: 16, gap: 16 }}>
      <Txt weight="bold">Mot de passe</Txt>
      {open ? (
        <>
          <PasswordField label="Mot de passe actuel" value={current} onChange={setCurrent} />
          <PasswordField label="Nouveau mot de passe" isNew value={next} onChange={setNext} />
          <Button label="Modifier le mot de passe" loading={saving} disabled={!current || next.length < 6} onPress={() => void save()} />
          <Button label="Annuler" variant="ghost" onPress={() => setOpen(false)} />
        </>
      ) : (
        <Button label="Changer de mot de passe" variant="outline" onPress={() => setOpen(true)} />
      )}
    </Card>
  );
}

function DeleteAccount() {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    const { error } = await supabase.functions.invoke("delete-account");
    if (error) {
      setDeleting(false);
      toast({ title: "Échec de la suppression", description: error.message, error: true });
      return;
    }
    toast({ title: "Au revoir", description: "Votre compte a été supprimé. À bientôt peut-être !" });
    await supabase.auth.signOut({ scope: "local" });
  };

  const confirm = () =>
    Alert.alert(
      "Supprimer définitivement votre compte ?",
      "Vos favoris, abonnements, préférences et notifications seront supprimés. Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer mon compte", style: "destructive", onPress: () => void remove() },
      ],
    );

  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <Txt weight="bold" tone="danger">
        Supprimer mon compte
      </Txt>
      <Txt size={13} tone="muted">
        Efface votre compte et toutes ses données, sur le site comme dans l&apos;application.
      </Txt>
      <Button label="Supprimer mon compte" variant="danger" loading={deleting} onPress={confirm} />
    </Card>
  );
}
