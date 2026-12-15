import React, { createContext, useContext } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  TextInputProps,
  Linking,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PALET_TERANG } from "./tema/paletWarna";
export const Theme = createContext(PALET_TERANG);
export const row = {
  flexDirection: "row",
  alignItems: "center",
  gap: 10,
} as const;
export function T({ children, size = 16, bold = false, color, style }: any) {
  const c = useContext(Theme);
  return (
    <Text
      accessibilityRole={size > 23 ? "header" : undefined}
      selectable
      style={[
        {
          color: color || c.teksUtama,
          fontSize: size,
          lineHeight: Math.round(size * 1.38),
          fontWeight: bold ? "700" : "400",
          letterSpacing: size >= 24 ? -0.65 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Note({ children }: any) {
  return (
    <T size={14} color={useContext(Theme).teksSekunder}>
      {children}
    </T>
  );
}
export function Card({ children, tint = false }: any) {
  let c = useContext(Theme);
  return (
    <View
      style={{
        padding: 18,
        gap: 12,
        borderRadius: 24,
        backgroundColor: tint ? c.utamaLembut : c.permukaan,
        borderWidth: c.garis === c.teksUtama ? 1 : 0,
        borderColor: c.garis,
      }}
    >
      {children}
    </View>
  );
}
export type Icon = keyof typeof Ionicons.glyphMap;
export function B({
  label,
  icon,
  on,
  primary = false,
  disabled = false,
  selected = false,
}: {
  label: string;
  icon?: Icon;
  on: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
}) {
  const c = useContext(Theme),
    color = primary ? c.utamaTeks : c.utama;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={on}
      style={({ pressed }) => [
        row,
        {
          alignSelf: "stretch",
          justifyContent: "center",
          paddingHorizontal: 16,
          paddingVertical: 10,
          minHeight: 48,
          borderRadius: 30,
          backgroundColor: primary
            ? c.utama
            : selected
              ? c.utamaLembut
              : c.permukaan,
          opacity: pressed || disabled ? 0.55 : 1,
          borderColor: selected ? c.utama : c.garis,
          borderWidth: primary ? 0 : 1,
        },
      ]}
    >
      {selected || icon ? (
        <Ionicons
          name={selected ? "checkmark-circle" : icon}
          color={color}
          size={20}
        />
      ) : null}
      <T style={{ flexShrink: 1 }} bold size={15} color={color}>
        {label}
      </T>
    </Pressable>
  );
}
export function Item({
  title,
  sub,
  icon,
  on,
}: {
  title: string;
  sub?: string;
  icon: Icon;
  on: () => void;
}) {
  const c = useContext(Theme);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={on}
      style={({ pressed }) => [
        row,
        {
          gap: 14,
          padding: 15,
          backgroundColor: pressed ? c.utamaLembut : c.permukaan,
          borderRadius: 19,
        },
      ]}
    >
      <View
        style={{
          backgroundColor: c.utamaLembut,
          borderRadius: 16,
          padding: 12,
        }}
      >
        <Ionicons name={icon} size={23} color={c.utama} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T bold>{title}</T>
        {sub && <Note>{sub}</Note>}
      </View>
      <Ionicons name="chevron-forward" size={17} color={c.teksSekunder} />
    </Pressable>
  );
}
export function Field(props: TextInputProps) {
  const c = useContext(Theme);
  return (
    <TextInput
      accessibilityLabel={props.placeholder}
      autoCapitalize="none"
      placeholderTextColor={c.teksSekunder}
      {...props}
      style={[
        {
          color: c.teksUtama,
          backgroundColor: c.permukaan,
          padding: 15,
          fontSize: 16,
          minHeight: 54,
          borderWidth: 1,
          borderColor: c.teksSekunder,
          borderRadius: 14,
        },
        props.style,
      ]}
    />
  );
}
export const open = (url: string) =>
  Linking.openURL(url).catch(() =>
    Alert.alert("Tidak bisa membuka tautan", url),
  );
