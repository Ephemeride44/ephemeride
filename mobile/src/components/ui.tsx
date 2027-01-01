import { Image } from "expo-image";
import type { LucideIcon } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewProps,
  type ViewStyle,
} from "react-native";

import { fonts } from "@/lib/fonts";
import { initials } from "@/lib/text";
import { radius, shadow, usePalette, type Palette } from "@/lib/theme";

type Tone = "ink" | "muted" | "danger" | "onBrand" | "onPrimary" | "peach" | "violet" | "green";

interface TxtProps extends TextProps {
  size?: number;
  weight?: keyof typeof fonts;
  tone?: Tone;
  upper?: boolean;
}

/** Texte de l'app. La graisse choisit la police : Android ne la synthétise pas. */
export function Txt({ size = 15, weight = "regular", tone = "ink", upper, style, ...props }: TxtProps) {
  const palette = usePalette();
  return (
    <Text
      {...props}
      style={[
        { color: palette[tone], fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * 1.4) },
        upper && { textTransform: "uppercase", letterSpacing: 0.4 },
        style,
      ]}
    />
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: "primary" | "peach" | "outline" | "ghost" | "danger";
  small?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

function buttonColors(variant: NonNullable<ButtonProps["variant"]>, p: Palette) {
  switch (variant) {
    case "primary":
      return { bg: p.primary, border: p.primary, tone: "onPrimary" as const };
    case "peach":
      return { bg: p.peach, border: p.peach, tone: "onBrand" as const };
    case "outline":
      return { bg: "transparent", border: p.line, tone: "ink" as const };
    case "danger":
      return { bg: "transparent", border: p.danger, tone: "danger" as const };
    case "ghost":
      return { bg: "transparent", border: "transparent", tone: "muted" as const };
  }
}

export function Button({ label, onPress, icon: Icon, variant = "primary", small, loading, disabled, style }: ButtonProps) {
  const palette = usePalette();
  const { bg, border, tone } = buttonColors(variant, palette);
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      hitSlop={small ? 6 : 0}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
        small && styles.buttonSmall,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={palette[tone]} /> : Icon && <Icon size={small ? 16 : 18} color={palette[tone]} />}
      <Txt weight="semibold" size={small ? 13 : 15} tone={tone} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  badge?: boolean;
}

export function IconButton({ icon: Icon, label, onPress, color, size = 22, badge }: IconButtonProps) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: palette.soft }]}
    >
      <Icon size={size} color={color ?? palette.muted} />
      {badge && <View style={[styles.badge, { borderColor: palette.bg }]} />}
    </Pressable>
  );
}

export function Card({ style, ...props }: ViewProps) {
  const palette = usePalette();
  return <View {...props} style={[{ backgroundColor: palette.surface, borderRadius: radius.md }, shadow(palette), style]} />;
}

interface TagProps {
  label: string;
  background?: string;
  color?: string;
  upper?: boolean;
}

export function Tag({ label, background, color, upper }: TagProps) {
  const palette = usePalette();
  return (
    <View style={[styles.tag, { backgroundColor: background ?? palette.soft }]}>
      <Txt size={11} weight="semibold" upper={upper} style={{ color: color ?? palette.muted }}>
        {label}
      </Txt>
    </View>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <Txt size={13} weight="semibold" style={{ marginBottom: 6 }}>
      {children}
    </Txt>
  );
}

interface FieldProps extends TextInputProps {
  label?: string;
}

export function Field({ label, style, onFocus, onBlur, ...props }: FieldProps) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ flexGrow: 1 }}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={palette.muted}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            backgroundColor: palette.field,
            borderColor: focused ? palette.violet : palette.line,
            color: props.editable === false ? palette.muted : palette.ink,
            fontFamily: fonts.regular,
          },
          style,
        ]}
      />
    </View>
  );
}

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  /** Carré arrondi (organisateur·ices) plutôt que rond (comptes). */
  square?: boolean;
}

export function Avatar({ name, uri, size = 40, square }: AvatarProps) {
  const palette = usePalette();
  const shape = { width: size, height: size, borderRadius: square ? radius.md : size / 2 };
  if (uri) return <Image source={uri} style={shape} contentFit="cover" accessibilityLabel={name} />;
  return (
    <View
      style={[
        shape,
        styles.center,
        { backgroundColor: palette.violet, backgroundImage: `linear-gradient(135deg, ${palette.peach}, ${palette.violet})` },
      ]}
    >
      <Txt weight="semibold" size={size * 0.38} style={{ color: "#FFFFFF" }}>
        {initials(name)}
      </Txt>
    </View>
  );
}

interface ToggleRowProps {
  icon: LucideIcon;
  color: string;
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  children?: ReactNode;
}

export function ToggleRow({ icon: Icon, color, title, description, value, onChange, children }: ToggleRowProps) {
  const palette = usePalette();
  return (
    <Card style={{ padding: 16, gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Icon size={20} color={color} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Txt weight="semibold">{title}</Txt>
          <Txt size={13} tone="muted">
            {description}
          </Txt>
        </View>
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: palette.violet, false: palette.line }}
          thumbColor="#FFFFFF"
        />
      </View>
      {value && children}
    </Card>
  );
}

interface NoticeProps {
  text: string;
  loading?: boolean;
  onRetry?: () => void;
}

/** Message centré : chargement, liste vide ou erreur. */
export function Notice({ text, loading, onRetry }: NoticeProps) {
  const palette = usePalette();
  return (
    <View style={styles.notice}>
      {loading && <ActivityIndicator color={palette.violet} />}
      <Txt tone="muted" style={{ textAlign: "center" }}>
        {text}
      </Txt>
      {onRetry && <Button label="Réessayer" variant="outline" small onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: 12 },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: "#EF4444",
  },
  tag: { alignSelf: "flex-start", borderRadius: radius.tag, paddingHorizontal: 9, paddingVertical: 3 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  notice: { alignItems: "center", gap: 14, paddingVertical: 40, paddingHorizontal: 24 },
});
