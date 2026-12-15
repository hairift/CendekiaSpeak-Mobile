import { useSpeaking } from "./playback";
import React, { useState } from "react";
import { View } from "react-native";
import type { Voice } from "expo-speech";
import { B, T, Note, Card, row } from "./ui";
import type { Profile } from "./layanan/local";
const ref: Record<string, string> = {
  afh: "Isla",
  fis: "Lily",
  ahp: "Diya",
  ena: "Anya",
  tfn: "Ada",
  iob: "Mia",
  iog: "Ella",
  sfg: "Grace",
  tpc: "Emma",
  tpf: "Sofia",
  aub: "Jack",
  aud: "Noah",
  gbb: "Oliver",
  gbd: "Henry",
  rjs: "James",
  end: "Arjun",
  iol: "Ethan",
  iom: "Liam",
  tpd: "Ryan",
};
const regions: Record<string, string> = {
  US: "Amerika",
  GB: "Britania",
  AU: "Australia",
  IN: "India",
  NG: "Nigeria",
  CA: "Kanada",
  ZA: "Afrika Selatan",
  IE: "Irlandia",
  NZ: "Selandia Baru",
};
export function voiceInfo(v: Voice, i: number) {
  const code = v.identifier.match(/-x-([a-z]{3})-/i)?.[1].toLowerCase() || "";
  const name =
    ref[code] ||
    v.name.match(
      /\b(Zira|David|Mark|Samantha|Daniel|Karen|Susan|Victoria|Alex|Hazel)\b/i,
    )?.[0];
  const female =
    /^(Isla|Lily|Diya|Anya|Ada|Mia|Ella|Grace|Emma|Sofia|Zira|Samantha|Karen|Susan|Victoria|Hazel)$/i;
  const location = v.language.split(/[-_]/)[1]?.toUpperCase();
  return {
    voice: v.identifier,
    group: !name ? "Lainnya" : female.test(name) ? "Perempuan" : "Laki-laki",
    label: name || "Suara " + (i + 1),
    region: regions[location] || "Bahasa Inggris",
    online: v.identifier.includes("network"),
  };
}
export function Voices({
  voices,
  p,
  preview,
  select,
}: {
  voices: Voice[];
  p: Profile;
  preview: (v: string) => void;
  select: (v: string) => void;
}) {
  const active = useSpeaking();
  const all = voices
    .map(voiceInfo)
    .sort((a, b) => Number(a.online) - Number(b.online));
  const current = all.find((v) => v.voice === p.voice);
  const [filter, F] = useState("");
  const groups = ["Perempuan", "Laki-laki", "Lainnya"].filter((x) =>
    all.some((v) => v.group === x),
  );
  const group = filter || current?.group || groups[0];
  return (
    <>
      <Note>
        Pilihanmu ·{" "}
        {current
          ? current.label + " dari " + current.region
          : "Suara bawaan HP"}
      </Note>
      <B
        label={
          active === "voice:" ? "Hentikan contoh" : "Gunakan suara bawaan HP"
        }
        icon={active === "voice:" ? "stop" : "volume-high"}
        selected={!p.voice && active !== "voice:"}
        on={() => {
          select("");
          preview("");
        }}
      />
      <View style={[row, { flexWrap: "wrap" }]}>
        {groups.map((g) => (
          <B key={g} label={g} selected={group === g} on={() => F(g)} />
        ))}
      </View>
      {all
        .filter((v) => v.group === group)
        .map((v) => (
          <Card key={v.voice} tint>
            <T size={20} bold>
              {v.label}
            </T>
            <Note>
              {v.region}
              {v.online
                ? " · Perlu internet"
                : v.voice.endsWith("-local")
                  ? " · Di HP"
                  : ""}
            </Note>
            <View style={[row, { flexWrap: "wrap" }]}>
              <B
                icon={active === "voice:" + v.voice ? "stop" : "play"}
                label={active === "voice:" + v.voice ? "Hentikan" : "Contoh"}
                on={() => preview(v.voice)}
              />
              <B
                selected={p.voice === v.voice}
                label={p.voice === v.voice ? "Dipilih" : "Pilih"}
                on={() => select(v.voice)}
              />
            </View>
          </Card>
        ))}
    </>
  );
}
