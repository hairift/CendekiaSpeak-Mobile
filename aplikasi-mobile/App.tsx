import React, { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import {
  ambilKatalogVideo,
  ambilProfilAktif,
  hentikanSuaraSupertonic,
  jelajahKamus,
  muatPengaturanLokal,
  simpanModeTema,
  simpanToken,
} from "./src/layanan/apiKlien";
import { LayarAutentikasi } from "./src/layar/LayarAutentikasi";
import { LayarBelajar } from "./src/layar/LayarBelajar";
import {
  LayarBeranda,
  type NamaTabUtama,
  type SubTabBelajar,
} from "./src/layar/LayarBeranda";
import { LayarProfil } from "./src/layar/LayarProfil";
import { LayarToefl } from "./src/layar/LayarToefl";
import { LayarTutorSela } from "./src/layar/LayarTutorSela";
import { ambilPalet, type ModeTema } from "./src/tema/paletWarna";
import type { ProfilPengguna } from "./src/tipe/modelData";

const DAFTAR_TAB: Array<{
  id: NamaTabUtama;
  label: string;
  ikon: keyof typeof Ionicons.glyphMap;
  ikonAktif: keyof typeof Ionicons.glyphMap;
}> = [
  { id: "beranda", label: "Beranda", ikon: "home-outline", ikonAktif: "home" },
  { id: "belajar", label: "Belajar", ikon: "book-outline", ikonAktif: "book" },
  { id: "sela", label: "Sela 3D", ikon: "mic-outline", ikonAktif: "mic" },
  { id: "toefl", label: "TOEFL", ikon: "school-outline", ikonAktif: "school" },
  { id: "profil", label: "Profil", ikon: "person-outline", ikonAktif: "person" },
];

export default function App() {
  const [siapAwal, setSiapAwal] = useState(false);
  const [modeTema, setModeTema] = useState<ModeTema>("terang");
  const [pengguna, setPengguna] = useState<ProfilPengguna | null>(null);
  const [tabAktif, setTabAktif] = useState<NamaTabUtama>("beranda");
  const [subTabBelajar, setSubTabBelajar] = useState<SubTabBelajar>("materi");
  const [totalVideo, setTotalVideo] = useState(362);
  const [totalLeksikon, setTotalLeksikon] = useState(645534);

  const palet = ambilPalet(modeTema);

  useEffect(() => {
    let aktif = true;
    const inisialisasi = async () => {
      try {
        const lokal = await muatPengaturanLokal();
        if (!aktif) return;
        setModeTema(lokal.tema);
        if (lokal.token) {
          const profil = await ambilProfilAktif().catch(() => null);
          if (aktif && profil) setPengguna(profil);
        }
        const [metaVid, metaKam] = await Promise.all([
          ambilKatalogVideo({ batas: 6 }).catch(() => null),
          jelajahKamus({ batas: 10 }).catch(() => null),
        ]);
        if (!aktif) return;
        if (metaVid?.totalSemua) setTotalVideo(metaVid.totalSemua);
        if (metaKam?.totalLeksikon) setTotalLeksikon(metaKam.totalLeksikon);
      } finally {
        if (aktif) setSiapAwal(true);
      }
    };
    inisialisasi();
    return () => {
      aktif = false;
    };
  }, []);

  const ubahTema = async (baru: ModeTema) => {
    setModeTema(baru);
    await simpanModeTema(baru);
  };

  const pindahTab = (tab: NamaTabUtama, subBelajar?: SubTabBelajar) => {
    hentikanSuaraSupertonic();
    if (subBelajar) setSubTabBelajar(subBelajar);
    setTabAktif(tab);
  };

  const keluarAkun = async () => {
    hentikanSuaraSupertonic();
    await simpanToken(null);
    setPengguna(null);
    setTabAktif("beranda");
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={["top", "left", "right", "bottom"]}
        style={[gaya.akar, { backgroundColor: palet.latar }]}
      >
        <StatusBar style={modeTema === "gelap" ? "light" : "dark"} />

        {!siapAwal ? (
          <View style={gaya.pusatMuat}>
            <ActivityIndicator size="large" color={palet.utama} />
          </View>
        ) : !pengguna ? (
          <LayarAutentikasi
            palet={palet}
            saatBerhasilMasuk={(profilBaru) => {
              setPengguna(profilBaru);
              setTabAktif("beranda");
            }}
          />
        ) : (
          <View style={gaya.kerangkaUtama}>
            <View style={gaya.kontenLayar}>
              {tabAktif === "beranda" && (
                <LayarBeranda
                  palet={palet}
                  pengguna={pengguna}
                  totalVideo={totalVideo}
                  totalLeksikon={totalLeksikon}
                  pindahTab={pindahTab}
                />
              )}
              {tabAktif === "belajar" && (
                <LayarBelajar
                  palet={palet}
                  pengguna={pengguna}
                  subTabAktif={subTabBelajar}
                  ubahSubTab={setSubTabBelajar}
                  saatProfilBerubah={setPengguna}
                />
              )}
              {tabAktif === "sela" && <LayarTutorSela palet={palet} />}
              {tabAktif === "toefl" && (
                <LayarToefl
                  palet={palet}
                  pengguna={pengguna}
                  saatProfilBerubah={setPengguna}
                />
              )}
              {tabAktif === "profil" && (
                <LayarProfil
                  palet={palet}
                  pengguna={pengguna}
                  modeTema={modeTema}
                  ubahTema={ubahTema}
                  saatProfilBerubah={setPengguna}
                  saatKeluar={keluarAkun}
                />
              )}
            </View>

            <View
              style={[
                gaya.bilahTabBawah,
                {
                  backgroundColor: palet.latarTab,
                  borderTopColor: palet.garis,
                },
              ]}
            >
              {DAFTAR_TAB.map((tab) => {
                const aktif = tabAktif === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: aktif }}
                    onPress={() => pindahTab(tab.id)}
                    style={gaya.itemTab}
                  >
                    <Ionicons
                      name={aktif ? tab.ikonAktif : tab.ikon}
                      size={22}
                      color={aktif ? palet.utama : palet.teksRedup}
                    />
                    <Text
                      style={[
                        gaya.labelTab,
                        { color: aktif ? palet.utama : palet.teksRedup },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const gaya = StyleSheet.create({
  akar: { flex: 1 },
  pusatMuat: { flex: 1, alignItems: "center", justifyContent: "center" },
  kerangkaUtama: { flex: 1 },
  kontenLayar: { flex: 1 },
  bilahTabBawah: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: 6,
  },
  itemTab: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  labelTab: {
    fontSize: 11,
    fontWeight: "600",
  },
});
