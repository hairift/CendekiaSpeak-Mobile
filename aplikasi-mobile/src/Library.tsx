import React, { useState } from "react";
import { View } from "react-native";
import { B, T, Card, Note, Field, Item, row } from "./ui";
import type { Media } from "./Practice";
import { useSpeaking, say } from "./playback";
import { Props } from "./Account";
import clips from "./data/clips.json";
import voa from "./data/voa.json";
import bbc from "./data/bbc.json";
import id from "./data/kamus_luring_id.json";
const notice =
  'WordNet Release 3.0\n\nThis software and database is being provided to you, the LICENSEE, by  \nPrinceton University under the following license.  By obtaining, using  \nand/or copying this software and database, you agree that you have  \nread, understood, and will comply with these terms and conditions.:  \n  \nPermission to use, copy, modify and distribute this software and  \ndatabase and its documentation for any purpose and without fee or  \nroyalty is hereby granted, provided that you agree to comply with  \nthe following copyright notice and statements, including the disclaimer,  \nand that the same appear on ALL copies of the software, database and  \ndocumentation, including modifications that you make for internal  \nuse or for distribution.  \n  \nWordNet 3.0 Copyright 2006 by Princeton University.  All rights reserved.  \n  \nTHIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON  \nUNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR  \nIMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON  \nUNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-  \nABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE  \nOF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT  \nINFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR  \nOTHER RIGHTS.  \n  \nThe name of Princeton University or Princeton may not be used in  \nadvertising or publicity pertaining to distribution of the software  \nand/or database.  Title to copyright in this software, database and  \nany associated documentation shall at all times remain with  \nPrinceton University and LICENSEE agrees to preserve same.  \n';
import en from "./data/english.json";
const words = Object.keys({ ...en, ...id }).sort();
export const count = words.length;
export function Library({
  choose,
  podcast,
}: {
  choose: (m: Media) => void;
  podcast: boolean;
}) {
  const [q, Q] = useState(""),
    [n, N] = useState(12),
    [short, S] = useState(!podcast);
  const items = (podcast ? bbc : short ? clips : voa).filter((m) =>
    m.title.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <>
      {!podcast && (
        <View style={[row, { flexWrap: "wrap" }]}>
          <B
            label="Dua bahasa"
            selected={short}
            on={() => {
              S(true);
              Q("");
              N(12);
            }}
          />
          <B
            label="Video belajar"
            selected={!short}
            on={() => {
              S(false);
              Q("");
              N(12);
            }}
          />
        </View>
      )}
      <Field
        placeholder="Cari judul atau topik"
        value={q}
        onChangeText={(x) => {
          Q(x);
          N(12);
        }}
      />
      <Note>
        {items.length}{" "}
        {podcast
          ? "episode · BBC 6 Minute English"
          : short
            ? "klip dengan teks Inggris dan Indonesia"
            : "video · VOA Learning English"}
      </Note>
      {items.slice(0, n).map((m) => (
        <Item
          key={m.url}
          title={m.title}
          icon={podcast ? "headset-outline" : "play-outline"}
          on={() => choose(m)}
        />
      ))}
      {items.length > n && <B label="Tampilkan lagi" on={() => N(n + 20)} />}
    </>
  );
}
export function Dictionary({ p, update }: Props) {
  const [license, showLicense] = useState(false);
  const playing = useSpeaking() === "dictionary";
  const [q, Q] = useState(""),
    [star, S] = useState(false),
    [word, W] = useState(""),
    [n, N] = useState(10),
    [detail, D] = useState("");
  const key = q.toLowerCase().trim(),
    list = (star ? p.stars : words).filter((x) => x.startsWith(key));
  async function lookup(w: string) {
    W(w);
    D("Mencari definisi…");
    try {
      const r = await fetch(
        "https://api.dictionaryapi.dev/api/v2/entries/en/" +
          encodeURIComponent(w),
      );
      if (!r.ok) throw Error();
      const data = (await r.json())[0];
      D(
        [
          data.phonetic,
          ...data.meanings
            .slice(0, 3)
            .map((x: any) => x.definitions[0].definition),
        ]
          .filter(Boolean)
          .join("\n"),
      );
    } catch {
      D("Belum ada definisi daring. Cek ejaan atau koneksi.");
    }
  }
  const local = (id as Record<string, string[]>)[word],
    english = (en as Record<string, string>)[word],
    saved = p.stars.includes(word);
  return (
    <>
      <Field
        placeholder="Ketik kata Inggris"
        value={q}
        onChangeText={(x) => {
          Q(x);
          W("");
          N(10);
        }}
      />
      <B
        label={"Tersimpan · " + p.stars.length}
        selected={star}
        icon="bookmark-outline"
        on={() => {
          S(!star);
          Q("");
          W("");
        }}
      />
      {word ? (
        <Card>
          <T size={24} bold>
            {word}
          </T>
          {Array.isArray(local) && (
            <T>
              {local[0]} {local[2]}
            </T>
          )}
          {typeof english === "string" && <T>{english}</T>}
          <B
            primary
            label={playing ? "Hentikan pelafalan" : "Dengar pelafalan"}
            icon={playing ? "stop" : "volume-high"}
            on={() => say(word, p, undefined, undefined, "dictionary")}
          />
          <B
            label={saved ? "Hapus dari tersimpan" : "Simpan kata"}
            icon="bookmark-outline"
            on={() =>
              update({
                stars: saved
                  ? p.stars.filter((x) => x !== word)
                  : [word, ...p.stars],
              })
            }
          />
          {detail ? (
            <Note>{detail}</Note>
          ) : (
            <B label="Cari definisi daring" on={() => lookup(word)} />
          )}
          <B label="Kembali ke daftar" on={() => W("")} />
        </Card>
      ) : (
        <>
          <Note>
            {list.length.toLocaleString("id-ID")} kata · definisi Inggris atau
            arti Indonesia
          </Note>
          {key && !list.includes(key) && (
            <B label={"Cari daring · " + key} on={() => lookup(key)} />
          )}
          {list.slice(0, n).map((w) => (
            <Item
              title={w}
              key={w}
              icon="book-outline"
              sub={(id as Record<string, string[]>)[w]?.[0]}
              on={() => {
                W(w);
                D("");
              }}
            />
          ))}
          {n < list.length && <B label="Tampilkan lagi" on={() => N(n + 20)} />}
        </>
      )}
      <B label="Lisensi WordNet" on={() => showLicense(!license)} />
      {license && <Note>{notice}</Note>}
    </>
  );
}
