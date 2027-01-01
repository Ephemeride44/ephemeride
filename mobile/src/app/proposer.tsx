import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { ImagePlus, X } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Chips } from "@/components/Chips";
import { DateTimeField } from "@/components/DateTimeField";
import { goBack, Screen } from "@/components/Screen";
import { SelectField } from "@/components/SelectField";
import { useToast } from "@/components/Toast";
import { Button, Card, Field, FieldLabel, IconButton, Txt } from "@/components/ui";
import { useCategories } from "@/hooks/useCategories";
import { useAppConfig } from "@/lib/appConfig";
import { daysOfWeek, today } from "@/lib/dates";
import { formatDepartment, selectDepartments } from "@/lib/departments";
import { pickImage } from "@/lib/image";
import { EMPTY_PROPOSAL, proposalDates, proposalProblem, submitProposal, type Proposal } from "@/lib/proposal";
import { useSession } from "@/lib/session";
import { plural } from "@/lib/text";
import { radius, usePalette } from "@/lib/theme";

/** Dernier département choisi, pour ne pas le redemander. */
const DEPARTMENT_KEY = "ephemeride:last-department";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map((value) => ({
  value,
  label: daysOfWeek[value][0].toUpperCase(),
  accessibilityLabel: daysOfWeek[value],
}));

const toggled = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

export default function ProposeScreen() {
  const palette = usePalette();
  const toast = useToast();
  const { user } = useSession();
  const categories = useCategories();
  const departments = selectDepartments(useAppConfig().departments);
  const [proposal, setProposal] = useState<Proposal>(EMPTY_PROPOSAL);
  const [sending, setSending] = useState(false);

  const update = (change: Partial<Proposal>) => setProposal((current) => ({ ...current, ...change }));

  useEffect(() => {
    void AsyncStorage.getItem(DEPARTMENT_KEY).then((code) => {
      if (code && departments.some((d) => d.code === code)) {
        setProposal((current) => ({ ...current, department: current.department ?? code }));
      }
    });
    // Au premier affichage seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseCover = async () => {
    try {
      const cover = await pickImage();
      if (cover) update({ cover });
    } catch {
      toast({ title: "Image illisible", description: "Essayez avec une autre image.", error: true });
    }
  };

  const submit = async () => {
    const problem = proposalProblem(proposal);
    if (problem) {
      toast({ title: "Proposition incomplète", description: problem, error: true });
      return;
    }
    setSending(true);
    try {
      const count = await submitProposal(proposal, user?.id ?? null);
      if (proposal.department) void AsyncStorage.setItem(DEPARTMENT_KEY, proposal.department);
      toast({
        title: "Proposition envoyée !",
        description:
          count > 1
            ? `${plural(count, "date")} proposées. Elles paraîtront après validation par l'équipe.`
            : "Elle paraîtra après validation par l'équipe. Merci !",
      });
      goBack();
    } catch (error) {
      toast({ title: "Envoi impossible", description: error instanceof Error ? error.message : (error as { message?: string })?.message, error: true });
      setSending(false);
    }
  };

  const dates = proposal.recurring ? proposalDates(proposal).length : 0;

  return (
    <Screen title="Proposer un événement" subtitle="Votre proposition est relue avant d'être publiée. Les champs marqués * sont obligatoires.">
      <Section title="Informations générales">
        <Chips
          label="Type d'événement"
          options={[
            { value: "single", label: "Ponctuel" },
            { value: "recurring", label: "Récurrent" },
          ]}
          selected={[proposal.recurring ? "recurring" : "single"]}
          onToggle={(type) => update({ recurring: type === "recurring" })}
        />
        <Field
          label="Nom de l'événement *"
          placeholder="ex : Atelier vélo Good'Huile"
          value={proposal.name}
          onChangeText={(name) => update({ name })}
        />
        {categories.length > 0 && (
          <View>
            <FieldLabel>Catégories (une ou plusieurs)</FieldLabel>
            <Chips
              label="Catégories"
              options={categories.map((category) => ({ value: category.id, label: category.name }))}
              selected={proposal.categoryIds}
              onToggle={(id) => update({ categoryIds: toggled(proposal.categoryIds, id) })}
            />
          </View>
        )}
        <View style={styles.pair}>
          <DateTimeField
            label={proposal.recurring ? "Du *" : "Date *"}
            mode="date"
            value={proposal.date}
            minimum={today()}
            onChange={(date) => update({ date })}
          />
          {proposal.recurring && (
            <DateTimeField
              label="Au *"
              mode="date"
              value={proposal.endDate}
              minimum={proposal.date || today()}
              onChange={(endDate) => update({ endDate })}
            />
          )}
        </View>
        {proposal.recurring && (
          <>
            <View>
              <FieldLabel>Jours *</FieldLabel>
              <Chips
                label="Jours"
                options={WEEKDAYS}
                selected={proposal.weekdays}
                onToggle={(day) => update({ weekdays: toggled(proposal.weekdays, day) })}
              />
            </View>
            <View>
              <FieldLabel>Rythme</FieldLabel>
              <Chips
                label="Rythme"
                options={[1, 2, 3, 4].map((value) => ({
                  value,
                  label: value === 1 ? "Chaque semaine" : `Toutes les ${value} sem.`,
                }))}
                selected={[proposal.interval]}
                onToggle={(interval) => update({ interval })}
              />
            </View>
            {dates > 0 && (
              <Txt size={13} tone="muted">
                {plural(dates, "date")} au total.
              </Txt>
            )}
          </>
        )}
        <View style={styles.pair}>
          <DateTimeField label="Début *" mode="time" value={proposal.startTime} onChange={(startTime) => update({ startTime })} />
          <DateTimeField label="Fin" mode="time" optional value={proposal.endTime} onChange={(endTime) => update({ endTime })} />
        </View>
        <Field
          label="Lien vers le site de l'événement"
          placeholder="ex : https://www.monevenement.com"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          value={proposal.url}
          onChangeText={(url) => update({ url })}
        />
      </Section>

      <Section title="Lieu">
        <Field label="Nom du lieu" placeholder="ex : La Solid'" value={proposal.place} onChangeText={(place) => update({ place })} />
        <Field label="Ville" placeholder="ex : CLISSON" value={proposal.city} onChangeText={(city) => update({ city })} />
        <SelectField
          label="Département *"
          placeholder="Choisir un département"
          value={proposal.department}
          options={departments.map(({ code }) => ({ value: code, label: formatDepartment(code) }))}
          onChange={(department) => update({ department })}
        />
      </Section>

      <Section title="Détails">
        <Field label="Prix" placeholder="ex : 5-8€, gratuit, prix libre" value={proposal.price} onChangeText={(price) => update({ price })} />
        <Field
          label="Public visé"
          placeholder="ex : à partir de 3 ans, tout public"
          value={proposal.audience}
          onChangeText={(audience) => update({ audience })}
        />
        <View>
          <FieldLabel>Affiche</FieldLabel>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={proposal.cover ? "Changer l'affiche" : "Ajouter une affiche"}
            onPress={() => void chooseCover()}
            style={[styles.cover, { borderColor: palette.line, backgroundColor: palette.field }]}
          >
            {proposal.cover ? (
              <Image source={proposal.cover.uri} style={{ width: "100%", height: 200 }} contentFit="contain" />
            ) : (
              <>
                <ImagePlus size={26} color={palette.muted} />
                <Txt tone="muted">Choisir une image</Txt>
              </>
            )}
          </Pressable>
          {proposal.cover && (
            <View style={[styles.removeCover, { backgroundColor: palette.bg }]}>
              <IconButton icon={X} size={18} label="Retirer l'affiche" onPress={() => update({ cover: null })} />
            </View>
          )}
        </View>
      </Section>

      <Section title="Contact">
        <Field
          label="Votre nom"
          autoComplete="name"
          value={proposal.contactName}
          onChangeText={(contactName) => update({ contactName })}
        />
        <Field
          label="Votre e-mail"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={proposal.contactEmail}
          onChangeText={(contactEmail) => update({ contactEmail })}
        />
      </Section>

      <Button label="Proposer l'événement" variant="peach" loading={sending} onPress={() => void submit()} />
    </Screen>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card style={{ padding: 16, gap: 16 }}>
    <Txt accessibilityRole="header" weight="bold" size={17}>
      {title}
    </Txt>
    {children}
  </Card>
);

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: 12 },
  cover: { minHeight: 110, alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderRadius: radius.md, overflow: "hidden" },
  removeCover: { position: "absolute", right: 6, top: 30, borderRadius: radius.md },
});
