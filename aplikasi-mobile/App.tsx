import React, { useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  Share,
  View,
  Text,
  Platform,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LocalIcon, type IconName } from "./src/Icon";

import { ambilPalet } from "./src/tema/paletWarna";
import { Auth, Edit, Report, Settings, colors } from "./src/Account";
import { Library, Dictionary, count } from "./src/Library";
import { Lesson, Player, Media, stop } from "./src/Practice";
import { lessons, level, classes, classOf } from "./src/data/lessons";
import { Profile, restore, save, logout } from "./src/layanan/local";
import {
  T,
  B,
  Item,
  Theme,
  row,
  Card,
  Field,
  Note,
  Icon,
  open,
} from "./src/ui";
import { LayarTutorSela } from "./src/layar/LayarTutorSela";
import bbc from "./src/data/bbc.json";
import forms from "./src/data/forms.json";
const prompts = [
  "Saya dapat mengenali ide utama setelah mendengarkan latihan.",
  "Saya dapat menangkap angka atau waktu dalam rekaman.",
  "Mengulang potongan audio membantu saya membedakan kata.",
  "Saya lebih percaya diri memulai percakapan bahasa Inggris.",
  "Saya dapat menanggapi pertanyaan sederhana secara lisan.",
  "Mendengarkan rekaman sendiri membantu saya mengenali bagian yang sulit diucapkan.",
  "Saya mudah menemukan latihan yang saya butuhkan.",
  "Saya dapat membaca teks pada layar dengan nyaman.",
  "Saya memahami arti ikon navigasi.",
  "Saya dapat mengubah pengaturan suara tanpa bantuan.",
  "Saya ingin melanjutkan latihan setelah penelitian selesai.",
  "Saya dapat menggunakan aplikasi secara rutin dengan perangkat saya.",
];
function Evaluation() {
  const [links, setLinks] = useState(forms),
    [answers, A] = useState<string[]>([]),
    [id, I] = useState(""),
    [note, N] = useState(""),
    [started, S] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(
      "https://raw.githubusercontent.com/hairift/CendekiaSpeak-Mobile/main/aplikasi-mobile/src/data/forms.json",
    )
      .then((r) => r.json())
      .then((raw) => {
        const valid = { ...forms };
        for (const k of Object.keys(forms) as (keyof typeof forms)[]) {
          const href = raw[k];
          if (
            typeof href === "string" &&
            /^https:\/\/(forms\.gle\/|docs\.google\.com\/forms\/)/.test(href)
          )
            valid[k] = href;
        }
        if (alive) setLinks(valid);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return (
    <>
      <Card tint>
        <T bold size={20}>
          Pengalaman pengguna
        </T>
        {!started ? (
          <>
            <Note>
              Isi 12 pernyataan di perangkat ini. Jawaban bersifat sementara dan
              hanya dibagikan jika kamu memilih tujuan sendiri.
            </Note>
            <B primary label="Isi kuesioner lokal" on={() => S(true)} />
          </>
        ) : answers.length < prompts.length ? (
          <>
            <Note>
              Butir {answers.length + 1} dari {prompts.length}
            </Note>
            <T bold>{prompts[answers.length]}</T>
            {[
              "1 · Sangat tidak setuju",
              "2 · Tidak setuju",
              "3 · Netral",
              "4 · Setuju",
              "5 · Sangat setuju",
              "Tidak mencoba",
            ].map((x, i) => (
              <B
                key={x}
                label={x}
                on={() => A([...answers, i === 5 ? "NA" : String(i + 1)])}
              />
            ))}
          </>
        ) : (
          <>
            <Field
              placeholder="Kode peserta, tanpa nama"
              value={id}
              maxLength={24}
              onChangeText={I}
            />
            <Field
              placeholder="Apa yang membantu atau perlu diubah?"
              multiline
              value={note}
              onChangeText={N}
            />
            <Note>
              {answers.map((a, i) => "P" + (i + 1) + " = " + a).join("  ·  ")}
            </Note>
            <B
              label="Bagikan jawaban"
              disabled={!id.trim()}
              primary
              on={() =>
                Share.share({
                  message:
                    "CendekiaSpeak 1.0 – " +
                    id.trim() +
                    "\n" +
                    answers
                      .map((a, i) => "P" + (i + 1) + " = " + a)
                      .join("\n") +
                    "\nP13 = " +
                    note,
                }).catch(() => {})
              }
            />
          </>
        )}
        {answers.length > 0 && (
          <B
            label="Koreksi jawaban terakhir"
            on={() => A(answers.slice(0, -1))}
          />
        )}
      </Card>
      {Object.entries(links).map(([title, url]) => (
        <Card key={title}>
          <T bold>{title}</T>
          {url ? (
            <B label="Buka formulir" on={() => open(url)} />
          ) : (
            <Note>Menunggu tautan dari tim peneliti.</Note>
          )}
        </Card>
      ))}
    </>
  );
}
const tabs: [string, Icon][] = [
  ["Beranda", "home"],
  ["Belajar", "headset"],
  ["Sela", "mic"],
  ["Kamus", "book"],
  ["Profil", "person"],
];
const day = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
};
export default function App() {
  const [ready, R] = useState(false),
    [p, P] = useState<Profile | null>(null),
    [page, G] = useState("Beranda"),
    [code, K] = useState(""),
    [err, E] = useState(""),
    [unit, U] = useState(0),
    [media, M] = useState<Media>(),
    [band, F] = useState(0),
    [offset, O] = useState(0),
    [query, Q] = useState("");
  const scroll = useRef<ScrollView>(null);
  const c = { ...ambilPalet(p?.dark ? "gelap" : "terang") };
  const tint = colors[p?.color || 0];
  Object.assign(
    c,
    p?.dark
      ? { utama: tint[3], utamaLembut: tint[4], teksRedup: "#B2BFCE" }
      : {
          utama: tint[1],
          utamaLembut: tint[2],
          latar: "#F2F5FB",
          garis: "#D1D9E6",
          teksRedup: "#536176",
          latarTab: "#FFFFFF",
        },
  );
  if (p?.contrast)
    Object.assign(c, {
      utama: p.dark ? "#FFE470" : "#003681",
      utamaLembut: p.dark ? "#202D45" : "#E2EDFF",
      garis: c.teksUtama,
      teksSekunder: c.teksUtama,
      teksRedup: c.teksUtama,
    });
  useEffect(() => {
    restore()
      .then(P)
      .catch(() => E("Gagal membaca data lokal."))
      .finally(() => R(true));
  }, []);
  function go(next: string) {
    stop();
    G(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const parent = ["Video", "Podcast", "Kurikulum", "Latihan"].includes(page)
    ? "Belajar"
    : ["Edit profil", "Pengaturan", "Laporkan bug", "Penelitian"].includes(page)
      ? "Profil"
      : page === "Pemutar"
        ? media?.url.includes("bbc.co.uk")
          ? "Podcast"
          : "Video"
        : "Beranda";
  const back = page === "Latihan" ? "Kurikulum" : parent;
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page === "Beranda" || !p || code) return false;
      go(back);
      return true;
    });
    return () => sub.remove();
  }, [page, p, code, back]);
  function update(changes: Partial<Profile>) {
    if (!p) return;
    const obj = { ...p, ...changes };
    P(obj);
    void save(obj).catch(() =>
      E("Progres belum tersimpan. Periksa ruang penyimpanan."),
    );
  }
  const events = p?.events || {},
    done = new Set(Object.values(events).flat());
  function mark(id: string) {
    const date = day(),
      list = events[date] || [];
    if (!list.includes(id))
      update({ events: { ...events, [date]: [...list, id] } });
  }
  const complete = lessons.filter((_, i) => done.has("u" + i)).length,
    next = Math.max(
      0,
      lessons.findIndex((_, i) => !done.has("u" + i)),
    );
  const shown =
    page === "Kurikulum"
      ? lessons
          .map((_, i) => i)
          .filter(
            (i) =>
              classOf(i) === band &&
              lessons[i]
                .slice(0, 2)
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
          )
      : [];
  function start(i: number) {
    U(i);
    F(classOf(i));
    Q("");
    O(Math.floor((i < 18 ? i % 6 : (i - 18) % 600) / 10) * 10);
    go("Latihan");
  }
  const props = { p: p!, go, update },
    pod = page === "Podcast" || (page === "Pemutar" && parent === "Podcast");
  const root = tabs.some(([t]) => t === page);
  const menu = (
    <>
      <Item
        title="Kurikulum"
        icon="layers-outline"
        sub="18 percakapan dan 3.000 latihan kalimat"
        on={() => go("Kurikulum")}
      />
      <Item
        title="Video"
        icon="film-outline"
        sub="1.000 video · 22 klip bilingual"
        on={() => go("Video")}
      />
      <Item
        title="Podcast"
        icon="headset-outline"
        sub={bbc.length + " episode · BBC Learning English"}
        on={() => go("Podcast")}
      />
    </>
  );
  const avatar = p?.photo ? (
    <Image
      source={{ uri: p.photo }}
      style={{ width: 50, height: 50, borderRadius: 25 }}
    />
  ) : (
    <View
      style={{
        backgroundColor: c.utamaLembut,
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <T size={21} bold color={c.utama}>
        {p?.nama[0].toUpperCase()}
      </T>
    </View>
  );
  const days = Array.from(
    { length: 7 },
    (_, i) => events[day(6 - i)]?.length || 0,
  );
  return (
    <SafeAreaProvider>
      <Theme.Provider value={c}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.latar }}>
          <StatusBar style={p?.dark ? "light" : "dark"} />
          {!ready ? (
            <ActivityIndicator style={{ flex: 1 }} />
          ) : (
            <>
              {!!err && <T color={c.bahaya}>{err}</T>}
              {p && !code && page === "Sela" ? (
                <LayarTutorSela palet={c} />
              ) : (
                <ScrollView
                  key={page + (p?.email || "")}
                  ref={scroll}
                  style={{ flex: 1, minHeight: 0 }}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{
                    paddingHorizontal: 18,
                    paddingTop: 20,
                    paddingBottom: 54,
                    gap: 13,
                    width: "100%",
                    maxWidth: 680,
                    alignSelf: "center",
                  }}
                >
                  {!p ? (
                    <Auth
                      done={(user, k) => {
                        K(k);
                        P(user);
                      }}
                    />
                  ) : code ? (
                    <Card>
                      <T bold size={25}>
                        Simpan kode pemulihan
                      </T>
                      <Note>
                        Salin kode ini sebelum melanjutkan. Kamu membutuhkannya
                        jika lupa kata sandi. Kode hanya tampil sekali.
                      </Note>
                      <Text selectable style={{ fontSize: 19, color: c.utama }}>
                        {code}
                      </Text>
                      <B primary label="Sudah saya simpan" on={() => K("")} />
                    </Card>
                  ) : (
                    <>
                      {page === "Beranda" ? (
                        <>
                          <View style={[row, { marginBottom: 8 }]}>
                            <View style={{ flex: 1 }}>
                              <T color={c.utama} bold size={14}>
                                CendekiaSpeak
                              </T>
                              <T bold size={27}>
                                Halo, {p.nama.split(" ")[0]}!
                              </T>
                            </View>
                            <Pressable
                              accessibilityLabel="Buka profil"
                              onPress={() => go("Profil")}
                            >
                              {avatar}
                            </Pressable>
                          </View>
                          <Card tint>
                            <View style={row}>
                              <LocalIcon
                                name="headset"
                                size={22}
                                color={c.utama}
                              />
                              <T bold color={c.utama} size={14}>
                                {level(next)}
                              </T>
                              <View style={{ flex: 1 }} />
                              {[13, 24, 34, 18, 29, 14].map((h, i) => (
                                <View
                                  key={i}
                                  style={{
                                    width: 5,
                                    height: h,
                                    marginLeft: -6,
                                    borderRadius: 4,
                                    backgroundColor: c.utama,
                                  }}
                                />
                              ))}
                            </View>
                            <T bold size={29}>
                              {lessons[next][0]}
                            </T>
                            <T>{lessons[next][6]}</T>
                            <B
                              primary
                              icon="play"
                              label={
                                complete === lessons.length
                                  ? "Ulangi latihan"
                                  : complete
                                    ? "Lanjutkan latihan"
                                    : "Mulai latihan"
                              }
                              on={() => start(next)}
                            />
                          </Card>
                          <Card>
                            <View style={row}>
                              <T bold style={{ flex: 1 }}>
                                Progres belajar
                              </T>
                              <T bold color={c.utama}>
                                {complete} / {lessons.length} latihan
                              </T>
                            </View>
                            <View
                              accessibilityRole="progressbar"
                              accessibilityValue={{
                                min: 0,
                                max: lessons.length,
                                now: complete,
                              }}
                              style={{
                                height: 9,
                                backgroundColor: c.utamaLembut,
                                borderRadius: 8,
                              }}
                            >
                              <View
                                style={{
                                  height: 9,
                                  borderRadius: 8,
                                  width: ((complete / lessons.length) * 100 +
                                    "%") as any,
                                  backgroundColor: c.utama,
                                }}
                              />
                            </View>
                            <Note>Aktivitas 7 hari terakhir</Note>
                            <View style={row}>
                              {days.map((n, i) => (
                                <View
                                  key={i}
                                  style={{
                                    flex: 1,
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <T size={13} bold>
                                    {n}
                                  </T>
                                  <View
                                    style={{
                                      height: 38,
                                      justifyContent: "flex-end",
                                    }}
                                  >
                                    <View
                                      style={{
                                        width: 19,
                                        height: n
                                          ? Math.max(
                                              4,
                                              (n / Math.max(...days)) * 38,
                                            )
                                          : 2,
                                        backgroundColor: n ? c.utama : c.garis,
                                        borderRadius: 6,
                                      }}
                                    />
                                  </View>
                                  <Note>
                                    {i === 6
                                      ? "Kini"
                                      : day(6 - i).split("-")[2]}
                                  </Note>
                                </View>
                              ))}
                            </View>
                            <Note>
                              Unit selesai atau media berbeda yang disimak
                              minimal 10 detik per hari, atau separuh klip
                              pendek.
                            </Note>
                          </Card>
                          <T bold size={20}>
                            Latihan pilihan
                          </T>
                          {menu}
                        </>
                      ) : (
                        <View style={row}>
                          {!root && (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel="Kembali"
                              style={{ padding: 12 }}
                              onPress={() => go(back)}
                            >
                              <LocalIcon
                                name="arrow-back"
                                size={23}
                                color={c.teksUtama}
                              />
                            </Pressable>
                          )}
                          <T bold size={27}>
                            {page}
                          </T>
                        </View>
                      )}
                      {page === "Belajar" && (
                        <>
                          <Card tint>
                            <T size={21} bold>
                              Dengar, tirukan, ceritakan.
                            </T>
                            <T>
                              Mulai dari situasi sehari-hari atau pilih topik
                              yang menarik bagimu.
                            </T>
                          </Card>
                          {menu}
                          <Item
                            title="Percakapan dengan Sela"
                            icon="mic-outline"
                            sub="Latihan langsung · perlu internet"
                            on={() => go("Sela")}
                          />
                        </>
                      )}
                      {page === "Kurikulum" && (
                        <>
                          <T bold size={20}>
                            Pilih kelas
                          </T>
                          <Note>
                            Mulai dari percakapan singkat atau latih satu
                            kalimat sekaligus. Kelas kalimat diurutkan menurut
                            panjang teks.
                          </Note>
                          {[0, 3].map((a, j) => (
                            <React.Fragment key={a}>
                              <T bold>{j ? "Latihan kalimat" : "Percakapan"}</T>
                              <View style={[row, { flexWrap: "wrap" }]}>
                                {classes.map(
                                  (x, i) =>
                                    (j ? i >= 3 : i < 3) && (
                                      <B
                                        key={i}
                                        label={x}
                                        selected={band === i}
                                        on={() => {
                                          F(i);
                                          Q("");
                                          O(0);
                                        }}
                                      />
                                    ),
                                )}
                              </View>
                            </React.Fragment>
                          ))}
                          <Field
                            placeholder="Cari judul atau kata bahasa Inggris"
                            value={query}
                            onChangeText={(v) => {
                              Q(v);
                              O(0);
                            }}
                          />
                          <Note>
                            {classes[band]} ·{" "}
                            {shown.length
                              ? offset +
                                1 +
                                "–" +
                                Math.min(offset + 10, shown.length) +
                                " dari " +
                                shown.length
                              : "Belum ada hasil"}
                          </Note>
                          {shown.length > 10 && (
                            <View style={[row, { flexWrap: "wrap" }]}>
                              <B
                                label="Sebelumnya"
                                disabled={!offset}
                                on={() => O(offset - 10)}
                              />
                              <B
                                label="Berikutnya"
                                disabled={offset + 10 >= shown.length}
                                on={() => O(offset + 10)}
                              />
                            </View>
                          )}
                          {shown.slice(offset, offset + 10).map((i) => (
                            <Item
                              key={i}
                              title={lessons[i][0]}
                              sub={
                                (done.has("u" + i) ? "Selesai · " : "") +
                                (i < 18
                                  ? "Simak dan tanggapi"
                                  : lessons[i][1].split(" ").length +
                                    " kata · Simak dan tirukan")
                              }
                              icon={
                                done.has("u" + i)
                                  ? "checkmark-circle"
                                  : "headset-outline"
                              }
                              on={() => start(i)}
                            />
                          ))}
                        </>
                      )}
                      {page === "Latihan" && (
                        <Lesson
                          i={unit}
                          p={p}
                          finish={() => {
                            mark("u" + unit);
                            go("Kurikulum");
                          }}
                        />
                      )}
                      {(page === "Video" || page === "Podcast") && (
                        <Library
                          podcast={pod}
                          choose={(m) => {
                            M(m);
                            go("Pemutar");
                          }}
                        />
                      )}
                      {page === "Pemutar" && media && (
                        <Player
                          m={media}
                          podcast={pod}
                          mark={() => mark(media.url)}
                        />
                      )}
                      {page === "Kamus" && <Dictionary {...props} />}
                      {page === "Profil" && (
                        <>
                          <Card tint>
                            <View style={row}>
                              {avatar}
                              <View style={{ flex: 1 }}>
                                <T bold size={21}>
                                  {p.nama}
                                </T>
                                <Note>{p.programStudi}</Note>
                              </View>
                            </View>
                            <B
                              label="Edit profil"
                              icon="pencil"
                              on={() => go("Edit profil")}
                            />
                          </Card>
                          <Item
                            title="Pengaturan"
                            sub="Tema, aksesibilitas, suara"
                            icon="settings-outline"
                            on={() => go("Pengaturan")}
                          />
                          <Item
                            title="Penelitian"
                            sub="Tes dan kuesioner"
                            icon="clipboard-outline"
                            on={() => go("Penelitian")}
                          />
                          <Item
                            title="Laporkan bug"
                            icon="bug-outline"
                            on={() => go("Laporkan bug")}
                          />
                          <B
                            label="Keluar"
                            icon="log-out-outline"
                            on={async () => {
                              await logout();
                              P(null);
                              M(undefined);
                              go("Beranda");
                            }}
                          />
                          <Note>
                            CendekiaSpeak 1.0 · Arif Triyana{"\n"}Universitas
                            Catur Insan Cendekia
                          </Note>
                        </>
                      )}
                      {page === "Pengaturan" && <Settings {...props} />}
                      {page === "Edit profil" && <Edit {...props} />}
                      {page === "Laporkan bug" && <Report />}
                      {page === "Penelitian" && (
                        <>
                          <Note>
                            Gunakan kode peserta yang sama pada setiap tahap.
                            Keikutsertaan bersifat sukarela.
                          </Note>
                          <Evaluation />
                        </>
                      )}
                    </>
                  )}
                </ScrollView>
              )}
              {p && !code && (
                <View
                  style={{
                    flexDirection: "row",
                    backgroundColor: c.latarTab,
                    paddingVertical: 9,
                    borderTopColor: c.garis,
                    borderTopWidth: 1,
                  }}
                >
                  {tabs.map(([t, icon]) => {
                    const selected =
                      t ===
                      (root ? page : page === "Pemutar" ? "Belajar" : parent);
                    return (
                      <Pressable
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        key={t}
                        onPress={() => go(t)}
                        style={{
                          flex: 1,
                          alignItems: "center",
                          gap: 5,
                          minHeight: 53,
                        }}
                      >
                        <View
                          style={{
                            paddingVertical: 5,
                            width: "84%",
                            maxWidth: 70,
                            borderRadius: 30,
                            alignItems: "center",
                            backgroundColor: selected
                              ? c.utamaLembut
                              : "transparent",
                          }}
                        >
                          <LocalIcon
                            size={23}
                            name={
                              selected ? icon : ((icon + "-outline") as Icon)
                            }
                            color={selected ? c.utama : c.teksSekunder}
                          />
                        </View>
                        <T
                          size={12}
                          bold={selected}
                          color={selected ? c.utama : c.teksSekunder}
                        >
                          {t}
                        </T>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </SafeAreaView>
      </Theme.Provider>
    </SafeAreaProvider>
  );
}
