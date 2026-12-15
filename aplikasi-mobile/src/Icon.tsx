import React from "react";
import { Image } from "react-native";
import images from "./data/icons.json";
export type IconName = keyof typeof images;
export function LocalIcon({
  name,
  size,
  color,
}: {
  name?: IconName;
  size: number;
  color: string;
}) {
  return (
    <Image
      accessible={false}
      resizeMode="contain"
      source={{ uri: images[name || "checkmark"] }}
      style={{ width: size, height: size, tintColor: color, flexShrink: 0 }}
    />
  );
}
