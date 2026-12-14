import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Video, ResizeMode } from "expo-av";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import {
  ambilDetailKata,
  ambilKartuKosakata,
  ambilKatalogVideo,
  ambilKurikulum,
  ambilProgresUnit,
  ambilUrlServer,
  hapusKartuKosakata,
  hentikanSuaraSupertonic,
  jelajahKamus,
  putarSuaraSupertonic,
  simpanKartuKosakata,
  simpanProgresUnit,
} from "../layanan/apiKlien";
import type { PaletWarna } from "../tema/paletWarna";
import type {
  DetailKamus,
  EntriKamus,
  KartuKosakata,
  ProfilPengguna,
  ProgresUnit,
  RingkasanSemester,
  UnitKurikulum,
  VideoBelajar,
} from "../tipe/modelData";
import type { SubTabBelajar } from "./LayarBeranda";

interface PropertiBelajar {
  palet: PaletWarna;
  pengguna: ProfilPengguna;
  subTabAktif: SubTabBelajar;
  ubahSubTab: (tab: SubTabBelajar) => void;
  saatProfilBerubah: (profilBaru: ProfilPengguna) => void;
}

const HURUF_AZ = "abcdefghijklmnopqrstuvwxyz".split("");

export function LayarBelajar({
  palet,
  pengguna,
  subTabAktif,
  ubahSubTab,
  saatProfilBerubah,
}: PropertiBelajar) {
  // State Kurikulum (51 Unit)
  const [semesterAktif, setSemesterAktif] = useState<number | null>(null);
  const [cariMateri, setCariMateri] = useState("");
  const [ringkasanSemester, setRingkasanSemester] = useState<RingkasanSemester[]>([]);
  const [daftarUnit, setDaftarUnit] = useState<UnitKurikulum[]>([]);
  const [progresMap, setProgresMap] = useState<Record<string, ProgresUnit>>({});
  const [memuatMateri, setMemuatMateri] = useState(true);
  const [unitTerpilih, setUnitTerpilih] = useState<UnitKurikulum | null>(null);
  const [tampilTerjemahan, setTampilTerjemahan] = useState(false);
  const [jawabanKuis, setJawabanKuis] = useState<Record<number, number>>({});
  const [hasilKuisUnit, setHasilKuisUnit] = useState<number | null>(null);

  // State Video (240+ Video)
  const [daftarVideo, setDaftarVideo] = useState<VideoBelajar[]>([]);
  const [totalVideoSemua, setTotalVideoSemua] = useState(0);
  const [totalVideoCocok, setTotalVideoCocok] = useState(0);
  const [halamanVideo, setHalamanVideo] = useState(1);
  const [totalHalVideo, setTotalHalVideo] = useState(1);
  const [cariVideo, setCariVideo] = useState("");
  const [filterLevelVideo, setFilterLevelVideo] = useState("semua");
  const [filterSumberVideo, setFilterSumberVideo] = useState("semua");
  const [memuatVideo, setMemuatVideo] = useState(false);
  const [videoTerpilih, setVideoTerpilih] = useState<VideoBelajar | null>(null);

  // State Kamus (645.534+ Kata & Kartu Pribadi)
  const [modeKartuSaya, setModeKartuSaya] = useState(false);
  const [cariKata, setCariKata] = useState("");
  const [hurufAktif, setHurufAktif] = useState("");
  const [halamanKamus, setHalamanKamus] = useState(1);
  const [totalHalKamus, setTotalHalKamus] = useState(1);
  const [totalLeksikon, setTotalLeksikon] = useState(645534);
  const [entriKamus, setEntriKamus] = useState<EntriKamus[]>([]);
  const [memuatKamus, setMemuatKamus] = useState(false);
  const [detailKata, setDetailKata] = useState<DetailKamus | null>(null);
  const [memuatDetailKata, setMemuatDetailKata] = useState(false);
  const [kartuSaya, setKartuSaya] = useState<KartuKosakata[]>([]);
  const [sedangPutarTts, setSedangPutarTts] = useState<string | null>(null);

  const petaKartu = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const k of kartuSaya) map[k.kata.toLowerCase()] = true;
    return map;
  }, [kartuSaya]);

  useEffect(() => {
    let aktif = true;
    const muatAwal = async () => {
      setMemuatMateri(true);
      try {
        const [dataKur, dataProg, dataKartu] = await Promise.all([
          ambilKurikulum({ semester: semesterAktif, q: cariMateri }),
          ambilProgresUnit().catch(() => []),
          ambilKartuKosakata().catch(() => []),
        ]);
        if (!aktif) return;
        setRingkasanSemester(dataKur.ringkasanSemester);
        setDaftarUnit(dataKur.unit);
        const peta: Record<string, ProgresUnit> = {};
        for (const p of dataProg) peta[p.slugUnit] = p;
        setProgresMap(peta);
        setKartuSaya(dataKartu);
      } finally {
        if (aktif) setMemuatMateri(false);
      }
    };
    muatAwal();
    return () => {
      aktif = false;
    };
  }, [semesterAktif, cariMateri]);

  useEffect(() => {
    if (subTabAktif !== "video") return;
    let aktif = true;
    const muat = async () => {
      setMemuatVideo(true);
      try {
        const res = await ambilKatalogVideo({
          q: cariVideo,
          level: filterLevelVideo,
          sumber: filterSumberVideo,
          halaman: halamanVideo,
          batas: 20,
        });
        if (!aktif) return;
        setDaftarVideo(res.video);
        setTotalVideoSemua(res.totalSemua);
        setTotalVideoCocok(res.totalCocok);
        setTotalHalVideo(res.totalHalaman);
      } finally {
        if (aktif) setMemuatVideo(false);
      }
    };
    muat();
    return () => {
      aktif = false;
    };
  }, [subTabAktif, cariVideo, filterLevelVideo, filterSumberVideo, halamanVideo]);

  useEffect(() => {
    if (subTabAktif !== "kamus" || modeKartuSaya) return;
    let aktif = true;
    const muat = async () => {
      setMemuatKamus(true);
      try {
        const res = await jelajahKamus({
          q: cariKata,
          huruf: hurufAktif,
          halaman: halamanKamus,
          batas: 30,
        });
        if (!aktif) return;
        setEntriKamus(res.entri);
        setTotalLeksikon(res.totalLeksikon);
        setTotalHalKamus(res.totalHalaman);
      } finally {
        if (aktif) setMemuatKamus(false);
      }
    };
    muat();
    return () => {
      aktif = false;
    };
  }, [subTabAktif, modeKartuSaya, cariKata, hurufAktif, halamanKamus]);

  const bunyikanTeks = async (id: string, teks: string, kecepatan = 1.0) => {
    setSedangPutarTts(id);
    try {
      await putarSuaraSupertonic(teks, pengguna.suaraTts || "F1", kecepatan);
    } catch {
      // Abaikan jika pemutaran dibatalkan pengguna
    } finally {
      setSedangPutarTts(null);
    }
  };

  const bukaDetailKata = async (kata: string) => {
    setMemuatDetailKata(true);
    setDetailKata({
      kata,
      terdaftarDiLeksikon: true,
      artiId: "",
      fonetik: "",
      definisi: [],
      sinonim: [],
    });
    try {
      const hasil = await ambilDetailKata(kata);
      setDetailKata(hasil);
    } finally {
      setMemuatDetailKata(false);
    }
  };

  const ubahStatusKartu = async (kata: string, artiId: string, contoh = "") => {
    const kunci = kata.toLowerCase();
    if (petaKartu[kunci]) {
      await hapusKartuKosakata(kunci);
      setKartuSaya((lama) => lama.filter((item) => item.kata.toLowerCase() !== kunci));
    } else {
      await simpanKartuKosakata(kunci, artiId || "Kosakata bahasa Inggris", contoh);
      const terbaru = await ambilKartuKosakata();
      setKartuSaya(terbaru);
    }
  };

  const selesaikanUnit = async (unit: UnitKurikulum) => {
    const daftarKuis = unit.latihanKuis || [];
    let skor = 100;
    if (daftarKuis.length > 0) {
      let benar = 0;
      daftarKuis.forEach((soal, idx) => {
        if (jawabanKuis[idx] === soal.indeksBenar) benar += 1;
      });
      skor = Math.round((benar / daftarKuis.length) * 100);
    }
    setHasilKuisUnit(skor);
    const profilBaru = await simpanProgresUnit(unit.slug, skor, 10);
    saatProfilBerubah(profilBaru);
    setProgresMap((lama) => ({
      ...lama,
      [unit.slug]: {
        slugUnit: unit.slug,
        selesai: true,
        skorKuis: skor,
        diperbaruiPada: new Date().toISOString(),
      },
    }));
  };

  const infoSemesterDipilih = ringkasanSemester.find((s) => s.semester === semesterAktif);

  return (
    <View style={[gaya.wadah, { backgroundColor: palet.latar }]}>
      <View style={[gaya.kepalaSegmen, { borderBottomColor: palet.garis }]}>
        <View style={[gaya.relSegmen, { backgroundColor: palet.permukaanHalus }]}>
          {(
            [
              { id: "materi", label: "Materi" },
              { id: "video", label: "Video" },
              { id: "kamus", label: "Kamus" },
            ] as Array<{ id: SubTabBelajar; label: string }>
          ).map((tab) => {
            const aktif = subTabAktif === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="button"
                onPress={() => {
                  hentikanSuaraSupertonic();
                  ubahSubTab(tab.id);
                }}
                style={[
                  gaya.tombolSegmen,
                  aktif && { backgroundColor: palet.permukaan },
                ]}
              >
                <Text
                  style={[
                    gaya.teksSegmen,
                    { color: aktif ? palet.teksUtama : palet.teksSekunder },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* --- SEGMEN 1: MATERI KURIKULUM (51 UNIT) --- */}
      {subTabAktif === "materi" && (
        <ScrollView
          contentContainerStyle={gaya.isiGulir}
          showsVerticalScrollIndicator={false}
        >
          <View style={[gaya.kotakCari, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
            <Ionicons name="search-outline" size={18} color={palet.teksRedup} />
            <TextInput
              value={cariMateri}
              onChangeText={setCariMateri}
              placeholder="Cari unit, topik, atau tata bahasa..."
              placeholderTextColor={palet.teksRedup}
              style={[gaya.inputCari, { color: palet.teksUtama }]}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={gaya.deretFilter}
          >
            {[
              { nilai: null, label: "Semua (51)" },
              { nilai: 1, label: "Semester 1" },
              { nilai: 2, label: "Semester 2" },
              { nilai: 3, label: "Semester 3" },
              { nilai: 4, label: "Lanjutan" },
              { nilai: 5, label: "Lintas Fakultas" },
            ].map((item) => {
              const aktif = semesterAktif === item.nilai;
              return (
                <Pressable
                  key={String(item.nilai)}
                  onPress={() => setSemesterAktif(item.nilai)}
                  style={[
                    gaya.cipFilter,
                    {
                      backgroundColor: aktif ? palet.utama : palet.permukaan,
                      borderColor: aktif ? palet.utama : palet.garis,
                    },
                  ]}
                >
                  <Text
                    style={[
                      gaya.teksCipFilter,
                      { color: aktif ? palet.utamaTeks : palet.teksSekunder },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {infoSemesterDipilih?.filePdf && (
            <Pressable
              onPress={() =>
                Linking.openURL(`${ambilUrlServer()}${infoSemesterDipilih.filePdf}`)
              }
              style={[
                gaya.barisPdf,
                { backgroundColor: palet.utamaLembut, borderColor: palet.garis },
              ]}
            >
              <Ionicons name="document-text-outline" size={18} color={palet.utama} />
              <Text style={[gaya.teksPdf, { color: palet.utama }]}>
                Buka Modul PDF Resmi ({infoSemesterDipilih.judul})
              </Text>
            </Pressable>
          )}

          {memuatMateri ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={palet.utama} />
          ) : (
            <View
              style={[
                gaya.daftarGaris,
                { backgroundColor: palet.permukaan, borderColor: palet.garis },
              ]}
            >
              {daftarUnit.map((unit, indeks) => {
                const selesai = Boolean(progresMap[unit.slug]?.selesai);
                return (
                  <Pressable
                    key={unit.slug}
                    onPress={() => {
                      setUnitTerpilih(unit);
                      setTampilTerjemahan(false);
                      setJawabanKuis({});
                      setHasilKuisUnit(null);
                    }}
                    style={[
                      gaya.barisItem,
                      indeks > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
                    ]}
                  >
                    <View
                      style={[
                        gaya.nomorUnit,
                        {
                          backgroundColor: selesai
                            ? palet.suksesLembut
                            : palet.permukaanHalus,
                        },
                      ]}
                    >
                      {selesai ? (
                        <Ionicons name="checkmark" size={16} color={palet.sukses} />
                      ) : (
                        <Text style={[gaya.teksNomor, { color: palet.teksSekunder }]}>
                          {indeks + 1}
                        </Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[gaya.judulItem, { color: palet.teksUtama }]}>
                        {unit.judul}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[gaya.subItem, { color: palet.teksSekunder }]}
                      >
                        {unit.fokusGrammar}
                      </Text>
                    </View>
                    <Text style={[gaya.lencanaCefr, { color: palet.utama }]}>
                      {unit.cefr || unit.level}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {/* --- SEGMEN 2: PERPUSTAKAAN 240+ VIDEO --- */}
      {subTabAktif === "video" && (
        <ScrollView
          contentContainerStyle={gaya.isiGulir}
          showsVerticalScrollIndicator={false}
        >
          <View style={[gaya.kotakCari, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
            <Ionicons name="search-outline" size={18} color={palet.teksRedup} />
            <TextInput
              value={cariVideo}
              onChangeText={(t) => {
                setCariVideo(t);
                setHalamanVideo(1);
              }}
              placeholder={`Cari dari ${totalVideoSemua || 240}+ video Inggris...`}
              placeholderTextColor={palet.teksRedup}
              style={[gaya.inputCari, { color: palet.teksUtama }]}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={gaya.deretFilter}
          >
            {[
              { id: "semua", label: `Semua (${totalVideoSemua})` },
              { id: "lokal", label: "Klip Luring (22)" },
              { id: "pemula", label: "Pemula" },
              { id: "menengah", label: "Menengah" },
              { id: "lanjutan", label: "Lanjutan" },
            ].map((f) => {
              const aktif =
                (f.id === "lokal" && filterSumberVideo === "lokal") ||
                (f.id !== "lokal" && filterSumberVideo === "semua" && filterLevelVideo === f.id);
              return (
                <Pressable
                  key={f.id}
                  onPress={() => {
                    if (f.id === "lokal") {
                      setFilterSumberVideo("lokal");
                      setFilterLevelVideo("semua");
                    } else {
                      setFilterSumberVideo("semua");
                      setFilterLevelVideo(f.id);
                    }
                    setHalamanVideo(1);
                  }}
                  style={[
                    gaya.cipFilter,
                    {
                      backgroundColor: aktif ? palet.utama : palet.permukaan,
                      borderColor: aktif ? palet.utama : palet.garis,
                    },
                  ]}
                >
                  <Text
                    style={[
                      gaya.teksCipFilter,
                      { color: aktif ? palet.utamaTeks : palet.teksSekunder },
                    ]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={[gaya.infoHitungan, { color: palet.teksSekunder }]}>
            Menampilkan {daftarVideo.length} dari {totalVideoCocok} video (Halaman{" "}
            {halamanVideo}/{totalHalVideo})
          </Text>

          {memuatVideo ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={palet.utama} />
          ) : (
            <View
              style={[
                gaya.daftarGaris,
                { backgroundColor: palet.permukaan, borderColor: palet.garis },
              ]}
            >
              {daftarVideo.map((video, idx) => (
                <Pressable
                  key={video.id}
                  onPress={() => setVideoTerpilih(video)}
                  style={[
                    gaya.barisItem,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
                  ]}
                >
                  <View
                    style={[
                      gaya.ikonVideo,
                      {
                        backgroundColor: video.youtubeId
                          ? palet.utamaLembut
                          : palet.suksesLembut,
                      },
                    ]}
                  >
                    <Ionicons
                      name={video.youtubeId ? "logo-youtube" : "film-outline"}
                      size={18}
                      color={video.youtubeId ? palet.utama : palet.sukses}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={2} style={[gaya.judulItem, { color: palet.teksUtama }]}>
                      {video.judul}
                    </Text>
                    <Text numberOfLines={1} style={[gaya.subItem, { color: palet.teksSekunder }]}>
                      {video.filmSumber} ({video.cefr})
                    </Text>
                  </View>
                  <Ionicons name="play-outline" size={18} color={palet.utama} />
                </Pressable>
              ))}
            </View>
          )}

          {totalHalVideo > 1 && (
            <View style={gaya.barisHalaman}>
              <Pressable
                disabled={halamanVideo <= 1}
                onPress={() => setHalamanVideo((h) => Math.max(1, h - 1))}
                style={[
                  gaya.tombolHalaman,
                  {
                    borderColor: palet.garis,
                    backgroundColor: palet.permukaan,
                    opacity: halamanVideo <= 1 ? 0.45 : 1,
                  },
                ]}
              >
                <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 13 }}>
                  Sebelumnya
                </Text>
              </Pressable>
              <Text style={{ color: palet.teksSekunder, fontSize: 13, fontWeight: "600" }}>
                {halamanVideo} / {totalHalVideo}
              </Text>
              <Pressable
                disabled={halamanVideo >= totalHalVideo}
                onPress={() => setHalamanVideo((h) => Math.min(totalHalVideo, h + 1))}
                style={[
                  gaya.tombolHalaman,
                  {
                    borderColor: palet.garis,
                    backgroundColor: palet.permukaan,
                    opacity: halamanVideo >= totalHalVideo ? 0.45 : 1,
                  },
                ]}
              >
                <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 13 }}>
                  Berikutnya
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      )}

      {/* --- SEGMEN 3: KAMUS 645.534+ KATA & KARTU KOSAKATA --- */}
      {subTabAktif === "kamus" && (
        <ScrollView
          contentContainerStyle={gaya.isiGulir}
          showsVerticalScrollIndicator={false}
        >
          <View style={gaya.barisModeKamus}>
            <Pressable
              onPress={() => setModeKartuSaya(false)}
              style={[
                gaya.cipFilter,
                {
                  backgroundColor: !modeKartuSaya ? palet.utama : palet.permukaan,
                  borderColor: !modeKartuSaya ? palet.utama : palet.garis,
                },
              ]}
            >
              <Text
                style={[
                  gaya.teksCipFilter,
                  { color: !modeKartuSaya ? palet.utamaTeks : palet.teksSekunder },
                ]}
              >
                Leksikon {totalLeksikon.toLocaleString("id-ID")} Kata
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setModeKartuSaya(true)}
              style={[
                gaya.cipFilter,
                {
                  backgroundColor: modeKartuSaya ? palet.utama : palet.permukaan,
                  borderColor: modeKartuSaya ? palet.utama : palet.garis,
                },
              ]}
            >
              <Text
                style={[
                  gaya.teksCipFilter,
                  { color: modeKartuSaya ? palet.utamaTeks : palet.teksSekunder },
                ]}
              >
                Kartu Saya ({kartuSaya.length})
              </Text>
            </Pressable>
          </View>

          {!modeKartuSaya ? (
            <>
              <View style={[gaya.kotakCari, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
                <Ionicons name="search-outline" size={18} color={palet.teksRedup} />
                <TextInput
                  value={cariKata}
                  onChangeText={(t) => {
                    setCariKata(t);
                    setHalamanKamus(1);
                  }}
                  autoCapitalize="none"
                  placeholder="Cari kosakata Inggris (contoh: resilient, invoice)..."
                  placeholderTextColor={palet.teksRedup}
                  style={[gaya.inputCari, { color: palet.teksUtama }]}
                />
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={gaya.deretFilter}
              >
                <Pressable
                  onPress={() => {
                    setHurufAktif("");
                    setHalamanKamus(1);
                  }}
                  style={[
                    gaya.tombolHuruf,
                    {
                      backgroundColor: hurufAktif === "" ? palet.utama : palet.permukaan,
                      borderColor: hurufAktif === "" ? palet.utama : palet.garis,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: hurufAktif === "" ? palet.utamaTeks : palet.teksSekunder,
                      fontWeight: "700",
                      fontSize: 12,
                    }}
                  >
                    Populer
                  </Text>
                </Pressable>
                {HURUF_AZ.map((h) => {
                  const aktif = hurufAktif === h;
                  return (
                    <Pressable
                      key={h}
                      onPress={() => {
                        setHurufAktif(h);
                        setCariKata("");
                        setHalamanKamus(1);
                      }}
                      style={[
                        gaya.tombolHuruf,
                        {
                          backgroundColor: aktif ? palet.utama : palet.permukaan,
                          borderColor: aktif ? palet.utama : palet.garis,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: aktif ? palet.utamaTeks : palet.teksSekunder,
                          fontWeight: "700",
                          fontSize: 12,
                        }}
                      >
                        {h.toUpperCase()}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {memuatKamus ? (
                <ActivityIndicator style={{ marginTop: 28 }} color={palet.utama} />
              ) : (
                <View
                  style={[
                    gaya.daftarGaris,
                    { backgroundColor: palet.permukaan, borderColor: palet.garis },
                  ]}
                >
                  {entriKamus.map((entri, idx) => (
                    <View
                      key={`${entri.kata}-${idx}`}
                      style={[
                        gaya.barisItem,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
                      ]}
                    >
                      <Pressable
                        onPress={() => bukaDetailKata(entri.kata)}
                        style={{ flex: 1 }}
                      >
                        <Text style={[gaya.judulItem, { color: palet.teksUtama }]}>
                          {entri.kata}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[gaya.subItem, { color: palet.teksSekunder }]}
                        >
                          {entri.artiId || "Ketuk untuk melihat definisi lengkap"}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Dengarkan ${entri.kata}`}
                        onPress={() => bunyikanTeks(entri.kata, entri.kata)}
                        style={[gaya.tombolIkonBulat, { backgroundColor: palet.utamaLembut }]}
                      >
                        <Ionicons
                          name={sedangPutarTts === entri.kata ? "volume-high" : "volume-medium-outline"}
                          size={18}
                          color={palet.utama}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {totalHalKamus > 1 && (
                <View style={gaya.barisHalaman}>
                  <Pressable
                    disabled={halamanKamus <= 1}
                    onPress={() => setHalamanKamus((h) => Math.max(1, h - 1))}
                    style={[
                      gaya.tombolHalaman,
                      { borderColor: palet.garis, backgroundColor: palet.permukaan, opacity: halamanKamus <= 1 ? 0.45 : 1 },
                    ]}
                  >
                    <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 13 }}>
                      Sebelumnya
                    </Text>
                  </Pressable>
                  <Text style={{ color: palet.teksSekunder, fontSize: 13 }}>
                    Hal {halamanKamus} / {totalHalKamus}
                  </Text>
                  <Pressable
                    disabled={halamanKamus >= totalHalKamus}
                    onPress={() => setHalamanKamus((h) => Math.min(totalHalKamus, h + 1))}
                    style={[
                      gaya.tombolHalaman,
                      { borderColor: palet.garis, backgroundColor: palet.permukaan, opacity: halamanKamus >= totalHalKamus ? 0.45 : 1 },
                    ]}
                  >
                    <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 13 }}>
                      Berikutnya
                    </Text>
                  </Pressable>
                </View>
              )}
            </>
          ) : kartuSaya.length === 0 ? (
            <View
              style={[
                gaya.kotakKosong,
                { backgroundColor: palet.permukaan, borderColor: palet.garis },
              ]}
            >
              <Ionicons name="bookmark-outline" size={28} color={palet.teksRedup} />
              <Text style={[gaya.judulItem, { color: palet.teksUtama, marginTop: 8 }]}>
                Belum ada kartu tersimpan
              </Text>
              <Text style={[gaya.subItem, { color: palet.teksSekunder, textAlign: "center" }]}>
                Ketuk kata di Leksikon lalu pilih Simpan ke Kartu untuk mengulang kosakata pilihan.
              </Text>
            </View>
          ) : (
            <View
              style={[
                gaya.daftarGaris,
                { backgroundColor: palet.permukaan, borderColor: palet.garis },
              ]}
            >
              {kartuSaya.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    gaya.barisItem,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[gaya.judulItem, { color: palet.teksUtama }]}>
                      {item.kata}
                    </Text>
                    <Text style={[gaya.subItem, { color: palet.teksSekunder }]}>
                      {item.artiId}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => bunyikanTeks(`kartu-${item.kata}`, item.kata)}
                    style={[gaya.tombolIkonBulat, { backgroundColor: palet.utamaLembut }]}
                  >
                    <Ionicons name="volume-medium-outline" size={18} color={palet.utama} />
                  </Pressable>
                  <Pressable
                    onPress={() => ubahStatusKartu(item.kata, item.artiId)}
                    style={[gaya.tombolIkonBulat, { backgroundColor: palet.bahayaLembut }]}
                  >
                    <Ionicons name="trash-outline" size={17} color={palet.bahaya} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* --- MODAL DETAIL UNIT KURIKULUM --- */}
      <Modal
        visible={Boolean(unitTerpilih)}
        animationType="slide"
        onRequestClose={() => {
          hentikanSuaraSupertonic();
          setUnitTerpilih(null);
        }}
      >
        {unitTerpilih && (
          <View style={[gaya.wadah, { backgroundColor: palet.latar }]}>
            <View style={[gaya.kepalaModal, { borderBottomColor: palet.garis, backgroundColor: palet.permukaan }]}>
              <Pressable
                onPress={() => {
                  hentikanSuaraSupertonic();
                  setUnitTerpilih(null);
                }}
                style={gaya.tombolTutup}
              >
                <Ionicons name="arrow-back" size={22} color={palet.teksUtama} />
              </Pressable>
              <Text numberOfLines={1} style={[gaya.judulModal, { color: palet.teksUtama }]}>
                {unitTerpilih.judul}
              </Text>
            </View>

            <ScrollView contentContainerStyle={gaya.isiModal}>
              <Text style={[gaya.subItem, { color: palet.utama, fontWeight: "700" }]}>
                Fokus Tata Bahasa: {unitTerpilih.fokusGrammar}
              </Text>
              <Text style={[gaya.paragraf, { color: palet.teksSekunder, marginTop: 8 }]}>
                {unitTerpilih.ringkasan}
              </Text>

              {unitTerpilih.teksBacaan && (
                <View style={[gaya.kotakBacaan, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
                  <View style={gaya.barisJudulKecil}>
                    <Text style={[gaya.judulItem, { color: palet.teksUtama }]}>
                      Teks Bacaan
                    </Text>
                    <Pressable
                      onPress={() => bunyikanTeks("bacaan", unitTerpilih.teksBacaan || "")}
                      style={[gaya.tombolAudioKecil, { backgroundColor: palet.utamaLembut }]}
                    >
                      <Ionicons name="volume-high-outline" size={15} color={palet.utama} />
                      <Text style={{ color: palet.utama, fontSize: 12, fontWeight: "700" }}>
                        Dengarkan
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={[gaya.paragraf, { color: palet.teksUtama, marginTop: 8 }]}>
                    {unitTerpilih.teksBacaan}
                  </Text>
                  {unitTerpilih.terjemahanBacaan && (
                    <>
                      <Pressable
                        onPress={() => setTampilTerjemahan(!tampilTerjemahan)}
                        style={{ marginTop: 10 }}
                      >
                        <Text style={{ color: palet.utama, fontWeight: "600", fontSize: 13 }}>
                          {tampilTerjemahan ? "Sembunyikan Terjemahan" : "Lihat Terjemahan Indonesia"}
                        </Text>
                      </Pressable>
                      {tampilTerjemahan && (
                        <Text style={[gaya.paragraf, { color: palet.teksSekunder, marginTop: 8 }]}>
                          {unitTerpilih.terjemahanBacaan}
                        </Text>
                      )}
                    </>
                  )}
                </View>
              )}

              {unitTerpilih.kosakataKunci && unitTerpilih.kosakataKunci.length > 0 && (
                <View style={{ marginTop: 18 }}>
                  <Text style={[gaya.judulItem, { color: palet.teksUtama, marginBottom: 10 }]}>
                    Kosakata Kunci
                  </Text>
                  <View style={[gaya.daftarGaris, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
                    {unitTerpilih.kosakataKunci.map((k, i) => (
                      <View
                        key={`${k.kata}-${i}`}
                        style={[gaya.barisItem, i > 0 && { borderTopWidth: 1, borderTopColor: palet.garis }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[gaya.judulItem, { color: palet.teksUtama }]}>{k.kata}</Text>
                          <Text style={[gaya.subItem, { color: palet.teksSekunder }]}>{k.arti}</Text>
                        </View>
                        <Pressable
                          onPress={() => bunyikanTeks(`unit-k-${i}`, k.kata)}
                          style={[gaya.tombolIkonBulat, { backgroundColor: palet.utamaLembut }]}
                        >
                          <Ionicons name="volume-medium-outline" size={17} color={palet.utama} />
                        </Pressable>
                        <Pressable
                          onPress={() => ubahStatusKartu(k.kata, k.arti, k.contoh)}
                          style={[gaya.tombolIkonBulat, { backgroundColor: palet.permukaanHalus }]}
                        >
                          <Ionicons
                            name={petaKartu[k.kata.toLowerCase()] ? "bookmark" : "bookmark-outline"}
                            size={17}
                            color={palet.utama}
                          />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {unitTerpilih.latihanKuis && unitTerpilih.latihanKuis.length > 0 && (
                <View style={{ marginTop: 20 }}>
                  <Text style={[gaya.judulItem, { color: palet.teksUtama, marginBottom: 10 }]}>
                    Latihan Pemahaman
                  </Text>
                  {unitTerpilih.latihanKuis.map((soal, idxSoal) => (
                    <View
                      key={idxSoal}
                      style={[gaya.kotakBacaan, { backgroundColor: palet.permukaan, borderColor: palet.garis, marginBottom: 12 }]}
                    >
                      <Text style={[gaya.judulItem, { color: palet.teksUtama, marginBottom: 10 }]}>
                        {idxSoal + 1}. {soal.pertanyaan}
                      </Text>
                      {soal.pilihan.map((opsi, idxOpsi) => {
                        const dipilih = jawabanKuis[idxSoal] === idxOpsi;
                        const benarSetelahKirim = hasilKuisUnit !== null && idxOpsi === soal.indeksBenar;
                        return (
                          <Pressable
                            key={idxOpsi}
                            onPress={() => setJawabanKuis((lama) => ({ ...lama, [idxSoal]: idxOpsi }))}
                            style={[
                              gaya.opsiKuis,
                              {
                                borderColor: benarSetelahKirim
                                  ? palet.sukses
                                  : dipilih
                                  ? palet.utama
                                  : palet.garis,
                                backgroundColor: benarSetelahKirim
                                  ? palet.suksesLembut
                                  : dipilih
                                  ? palet.utamaLembut
                                  : palet.latar,
                              },
                            ]}
                          >
                            <Text style={{ color: palet.teksUtama, fontSize: 14 }}>{opsi}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )}

              {hasilKuisUnit !== null && (
                <View style={[gaya.kotakHasil, { backgroundColor: palet.suksesLembut }]}>
                  <Text style={{ color: palet.sukses, fontWeight: "700", fontSize: 14 }}>
                    Unit tersimpan selesai dengan nilai {hasilKuisUnit}%.
                  </Text>
                </View>
              )}

              <Pressable
                onPress={() => selesaikanUnit(unitTerpilih)}
                style={[gaya.tombolAksiPenuh, { backgroundColor: palet.utama }]}
              >
                <Text style={{ color: palet.utamaTeks, fontWeight: "700", fontSize: 15 }}>
                  Simpan Progres Unit
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* --- MODAL PEMUTAR VIDEO + SHADOWING --- */}
      <Modal
        visible={Boolean(videoTerpilih)}
        animationType="slide"
        onRequestClose={() => {
          hentikanSuaraSupertonic();
          setVideoTerpilih(null);
        }}
      >
        {videoTerpilih && (
          <View style={[gaya.wadah, { backgroundColor: palet.latar }]}>
            <View style={[gaya.kepalaModal, { borderBottomColor: palet.garis, backgroundColor: palet.permukaan }]}>
              <Pressable
                onPress={() => {
                  hentikanSuaraSupertonic();
                  setVideoTerpilih(null);
                }}
                style={gaya.tombolTutup}
              >
                <Ionicons name="arrow-back" size={22} color={palet.teksUtama} />
              </Pressable>
              <Text numberOfLines={1} style={[gaya.judulModal, { color: palet.teksUtama }]}>
                {videoTerpilih.judul}
              </Text>
            </View>

            <ScrollView contentContainerStyle={gaya.isiModal}>
              <View style={gaya.bingkaiVideo}>
                {videoTerpilih.youtubeId ? (
                  Platform.OS === "web" ? (
                    React.createElement("iframe", {
                      src: `https://www.youtube.com/embed/${videoTerpilih.youtubeId}?rel=0`,
                      style: { width: "100%", height: 220, border: "none", borderRadius: 14 },
                      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
                      allowFullScreen: true,
                    })
                  ) : (
                    <WebView
                      source={{ uri: `https://www.youtube.com/embed/${videoTerpilih.youtubeId}?rel=0` }}
                      style={{ height: 220, borderRadius: 14 }}
                      allowsFullscreenVideo
                    />
                  )
                ) : Platform.OS === "web" ? (
                  React.createElement("video", {
                    src: `${ambilUrlServer()}${videoTerpilih.videoUrl}`,
                    controls: true,
                    playsInline: true,
                    style: { width: "100%", height: 220, borderRadius: 14, backgroundColor: "#000" },
                  })
                ) : (
                  <Video
                    source={{ uri: `${ambilUrlServer()}${videoTerpilih.videoUrl}` }}
                    useNativeControls
                    resizeMode={ResizeMode.CONTAIN}
                    style={{ width: "100%", height: 220, borderRadius: 14, backgroundColor: "#000" }}
                  />
                )}
              </View>

              <Text style={[gaya.judulItem, { color: palet.teksUtama, marginTop: 14 }]}>
                {videoTerpilih.judul}
              </Text>
              <Text style={[gaya.subItem, { color: palet.utama, marginTop: 4 }]}>
                {videoTerpilih.filmSumber} ({videoTerpilih.cefr})
              </Text>
              <Text style={[gaya.paragraf, { color: palet.teksSekunder, marginTop: 8 }]}>
                {videoTerpilih.deskripsi}
              </Text>

              <Text style={[gaya.judulItem, { color: palet.teksUtama, marginTop: 18, marginBottom: 8 }]}>
                Latihan Shadowing Subtitel
              </Text>
              <View style={[gaya.daftarGaris, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
                {(videoTerpilih.barisSubtitel || []).map((baris, i) => (
                  <View
                    key={i}
                    style={[gaya.barisItem, i > 0 && { borderTopWidth: 1, borderTopColor: palet.garis }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palet.teksUtama, fontSize: 14, fontWeight: "600" }}>
                        {baris.inggris}
                      </Text>
                      <Text style={{ color: palet.teksSekunder, fontSize: 12, marginTop: 3 }}>
                        {baris.indonesia}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => bunyikanTeks(`sub-${i}`, baris.inggris, 0.92)}
                      style={[gaya.tombolIkonBulat, { backgroundColor: palet.utamaLembut }]}
                    >
                      <Ionicons name="volume-high-outline" size={18} color={palet.utama} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* --- MODAL DETAIL KATA KAMUS --- */}
      <Modal
        visible={Boolean(detailKata)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailKata(null)}
      >
        <View style={gaya.lapisModalTengah}>
          {detailKata && (
            <View style={[gaya.kartuDetailKata, { backgroundColor: palet.permukaan, borderColor: palet.garis }]}>
              <View style={gaya.barisJudulKecil}>
                <View style={{ flex: 1 }}>
                  <Text style={[gaya.judulModal, { color: palet.teksUtama }]}>
                    {detailKata.kata}
                  </Text>
                  {detailKata.fonetik ? (
                    <Text style={{ color: palet.utama, fontSize: 13, marginTop: 2 }}>
                      {detailKata.fonetik}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => bunyikanTeks("modal-kata", detailKata.kata)}
                  style={[gaya.tombolIkonBulat, { backgroundColor: palet.utamaLembut }]}
                >
                  <Ionicons name="volume-high-outline" size={20} color={palet.utama} />
                </Pressable>
              </View>

              {memuatDetailKata ? (
                <ActivityIndicator style={{ marginVertical: 20 }} color={palet.utama} />
              ) : (
                <ScrollView style={{ maxHeight: 280, marginTop: 12 }}>
                  {detailKata.artiId ? (
                    <Text style={{ color: palet.sukses, fontWeight: "700", fontSize: 15, marginBottom: 10 }}>
                      Arti Indonesia: {detailKata.artiId}
                    </Text>
                  ) : null}
                  {detailKata.definisi.length > 0 ? (
                    detailKata.definisi.map((def, i) => (
                      <View key={i} style={{ marginBottom: 10 }}>
                        <Text style={{ color: palet.utama, fontSize: 12, fontWeight: "700" }}>
                          {def.kelasKata}
                        </Text>
                        <Text style={{ color: palet.teksUtama, fontSize: 14, lineHeight: 20 }}>
                          {def.makna}
                        </Text>
                        {def.contoh ? (
                          <Text style={{ color: palet.teksSekunder, fontSize: 12, fontStyle: "italic", marginTop: 2 }}>
                            "{def.contoh}"
                          </Text>
                        ) : null}
                      </View>
                    ))
                  ) : (
                    <Text style={{ color: palet.teksSekunder, fontSize: 13 }}>
                      Terdaftar dalam leksikon 645.534 kata Inggris. Tekan tombol suara untuk mendengar pelafalannya.
                    </Text>
                  )}
                </ScrollView>
              )}

              <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                <Pressable
                  onPress={() =>
                    ubahStatusKartu(
                      detailKata.kata,
                      detailKata.artiId || detailKata.definisi[0]?.makna || "Kosakata Inggris",
                      detailKata.definisi[0]?.contoh || ""
                    )
                  }
                  style={[
                    gaya.tombolModalAksi,
                    {
                      backgroundColor: petaKartu[detailKata.kata.toLowerCase()]
                        ? palet.suksesLembut
                        : palet.utama,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: petaKartu[detailKata.kata.toLowerCase()]
                        ? palet.sukses
                        : palet.utamaTeks,
                      fontWeight: "700",
                      fontSize: 13,
                    }}
                  >
                    {petaKartu[detailKata.kata.toLowerCase()] ? "Tersimpan" : "Simpan ke Kartu"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDetailKata(null)}
                  style={[gaya.tombolModalTutup, { borderColor: palet.garis }]}
                >
                  <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 13 }}>
                    Tutup
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  kepalaSegmen: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  relSegmen: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  tombolSegmen: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  teksSegmen: { fontSize: 14, fontWeight: "600" },
  isiGulir: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  kotakCari: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 46,
    marginBottom: 12,
  },
  inputCari: { flex: 1, fontSize: 14 },
  deretFilter: {
    gap: 8,
    paddingBottom: 12,
  },
  cipFilter: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  teksCipFilter: { fontSize: 13, fontWeight: "600" },
  barisPdf: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  teksPdf: { flex: 1, fontSize: 13, fontWeight: "600" },
  daftarGaris: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  barisItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  nomorUnit: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  teksNomor: { fontSize: 13, fontWeight: "700" },
  judulItem: { fontSize: 14, fontWeight: "700" },
  subItem: { fontSize: 12, marginTop: 2 },
  lencanaCefr: { fontSize: 12, fontWeight: "700" },
  ikonVideo: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  infoHitungan: { fontSize: 12, marginBottom: 10 },
  barisHalaman: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
  },
  tombolHalaman: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  barisModeKamus: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  tombolHuruf: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  tombolIkonBulat: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  kotakKosong: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
  },
  kepalaModal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tombolTutup: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  judulModal: { fontSize: 17, fontWeight: "700", flex: 1 },
  isiModal: {
    padding: 18,
    paddingBottom: 40,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  paragraf: { fontSize: 14, lineHeight: 22 },
  kotakBacaan: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 14,
  },
  barisJudulKecil: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  tombolAudioKecil: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  opsiKuis: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  kotakHasil: {
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  tombolAksiPenuh: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  bingkaiVideo: {
    borderRadius: 14,
    overflow: "hidden",
  },
  lapisModalTengah: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  kartuDetailKata: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
  },
  tombolModalAksi: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tombolModalTutup: {
    paddingHorizontal: 18,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
