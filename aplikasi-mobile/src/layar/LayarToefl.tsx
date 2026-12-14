import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ambilBankToefl,
  ambilRiwayatToefl,
  hentikanSuaraSupertonic,
  putarSuaraSupertonic,
  simpanHasilToefl,
} from "../layanan/apiKlien";
import type { PaletWarna } from "../tema/paletWarna";
import type {
  ProfilPengguna,
  RiwayatToefl,
  SoalToefl,
  WacanaToefl,
} from "../tipe/modelData";

interface PropertiToefl {
  palet: PaletWarna;
  pengguna: ProfilPengguna;
  saatProfilBerubah: (profilBaru: ProfilPengguna) => void;
}

type ModeUjianToefl = "penuh" | "diagnostik" | "listening" | "structure" | "reading";

const PAKET_UJIAN: Array<{
  mode: ModeUjianToefl;
  judul: string;
  rincian: string;
  durasiMenit: number;
}> = [
  {
    mode: "penuh",
    judul: "Simulasi TOEFL ITP Penuh",
    rincian: "140 soal (50 Listening, 40 Structure, 50 Reading) - 115 menit",
    durasiMenit: 115,
  },
  {
    mode: "diagnostik",
    judul: "Tes Diagnostik Cepat",
    rincian: "30 soal campuran (10 per bagian) - 25 menit",
    durasiMenit: 25,
  },
  {
    mode: "listening",
    judul: "Section 1: Listening Comprehension",
    rincian: "50 soal audio (Part A, Part B, Part C) - 35 menit",
    durasiMenit: 35,
  },
  {
    mode: "structure",
    judul: "Section 2: Structure & Written Expression",
    rincian: "40 soal tata bahasa (15 Completion, 25 Error Spotting) - 25 menit",
    durasiMenit: 25,
  },
  {
    mode: "reading",
    judul: "Section 3: Reading Comprehension",
    rincian: "50 soal (5 wacana universitas lintas bidang) - 55 menit",
    durasiMenit: 55,
  },
];

// Konversi skor mentah ke skala TOEFL ITP resmi (310 - 677)
function hitungSkorSkalaToefl(
  benarL: number,
  totalL: number,
  benarS: number,
  totalS: number,
  benarR: number,
  totalR: number
): { skorSkala: number; levelCefr: string } {
  const skalaBagian = (benar: number, total: number, maks: number) => {
    if (total <= 0) return 0;
    const rasio = benar / total;
    return Math.round(31 + rasio * (maks - 31));
  };

  const bagianAktif: number[] = [];
  if (totalL > 0) bagianAktif.push(skalaBagian(benarL, totalL, 68));
  if (totalS > 0) bagianAktif.push(skalaBagian(benarS, totalS, 68));
  if (totalR > 0) bagianAktif.push(skalaBagian(benarR, totalR, 67));

  const rataSkala =
    bagianAktif.length > 0
      ? bagianAktif.reduce((a, b) => a + b, 0) / bagianAktif.length
      : 31;

  const skorSkala = Math.max(310, Math.min(677, Math.round(rataSkala * 10)));
  const levelCefr =
    skorSkala >= 627
      ? "C1"
      : skorSkala >= 543
      ? "B2"
      : skorSkala >= 460
      ? "B1"
      : "A2";
  return { skorSkala, levelCefr };
}

function formatWaktu(detik: number): string {
  const menit = Math.floor(detik / 60);
  const sisa = detik % 60;
  return `${String(menit).padStart(2, "0")}:${String(sisa).padStart(2, "0")}`;
}

export function LayarToefl({
  palet,
  pengguna,
  saatProfilBerubah,
}: PropertiToefl) {
  const [riwayat, setRiwayat] = useState<RiwayatToefl[]>([]);
  const [memuatRiwayat, setMemuatRiwayat] = useState(true);

  // State ujian aktif
  const [modeAktif, setModeAktif] = useState<ModeUjianToefl | null>(null);
  const [memuatSoal, setMemuatSoal] = useState(false);
  const [daftarSoal, setDaftarSoal] = useState<SoalToefl[]>([]);
  const [daftarWacana, setDaftarWacana] = useState<WacanaToefl[]>([]);
  const [indeksAktif, setIndeksAktif] = useState(0);
  const [jawaban, setJawaban] = useState<Record<string, number>>({});
  const [sisaDetik, setSisaDetik] = useState(0);
  const [detikAwal, setDetikAwal] = useState(0);
  const [bukaDaftarNomor, setBukaDaftarNomor] = useState(false);
  const [sedangAudio, setSedangAudio] = useState(false);
  const [hasilAkhir, setHasilAkhir] = useState<{
    skorSkala: number;
    levelCefr: string;
    benarL: number;
    totalL: number;
    benarS: number;
    totalS: number;
    benarR: number;
    totalR: number;
  } | null>(null);
  const [bukaPembahasan, setBukaPembahasan] = useState(false);

  const petaWacana = useMemo(() => {
    const map: Record<string, WacanaToefl> = {};
    for (const w of daftarWacana) map[w.id] = w;
    return map;
  }, [daftarWacana]);

  const muatRiwayat = async () => {
    setMemuatRiwayat(true);
    try {
      const data = await ambilRiwayatToefl();
      setRiwayat(data);
    } catch {
      setRiwayat([]);
    } finally {
      setMemuatRiwayat(false);
    }
  };

  useEffect(() => {
    muatRiwayat();
  }, []);

  // Penghitung mundur ujian
  useEffect(() => {
    if (!modeAktif || hasilAkhir || sisaDetik <= 0) return;
    const timer = setInterval(() => {
      setSisaDetik((lama) => {
        if (lama <= 1) {
          clearInterval(timer);
          return 0;
        }
        return lama - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [modeAktif, hasilAkhir, sisaDetik]);

  const mulaiPaket = async (mode: ModeUjianToefl, durasiMenit: number) => {
    hentikanSuaraSupertonic();
    setMemuatSoal(true);
    setModeAktif(mode);
    setHasilAkhir(null);
    setBukaPembahasan(false);
    setJawaban({});
    setIndeksAktif(0);
    const totalDetik = durasiMenit * 60;
    setSisaDetik(totalDetik);
    setDetikAwal(totalDetik);

    try {
      const bank = await ambilBankToefl(mode);
      setDaftarSoal(bank.soal);
      setDaftarWacana(bank.wacana);
    } finally {
      setMemuatSoal(false);
    }
  };

  const selesaiUjian = async () => {
    hentikanSuaraSupertonic();
    let benarL = 0;
    let totalL = 0;
    let benarS = 0;
    let totalS = 0;
    let benarR = 0;
    let totalR = 0;

    for (const soal of daftarSoal) {
      const benar = jawaban[soal.id] === soal.indeksBenar;
      if (soal.bagian === "listening") {
        totalL += 1;
        if (benar) benarL += 1;
      } else if (soal.bagian === "structure") {
        totalS += 1;
        if (benar) benarS += 1;
      } else {
        totalR += 1;
        if (benar) benarR += 1;
      }
    }

    const { skorSkala, levelCefr } = hitungSkorSkalaToefl(
      benarL,
      totalL,
      benarS,
      totalS,
      benarR,
      totalR
    );
    setHasilAkhir({
      skorSkala,
      levelCefr,
      benarL,
      totalL,
      benarS,
      totalS,
      benarR,
      totalR,
    });

    const durasiTerpakai = Math.max(10, detikAwal - sisaDetik);
    try {
      const profilBaru = await simpanHasilToefl({
        mode: modeAktif || "penuh",
        benarListening: benarL,
        benarStructure: benarS,
        benarReading: benarR,
        totalSoal: daftarSoal.length,
        skorSkala,
        levelCefr,
        durasiDetik: durasiTerpakai,
      });
      saatProfilBerubah(profilBaru);
      muatRiwayat();
    } catch {
      // Tetap tampilkan hasil meskipun sinkronisasi gagal sementara
    }
  };

  const putarAudioSoal = async (naskah: string) => {
    setSedangAudio(true);
    try {
      await putarSuaraSupertonic(naskah, pengguna.suaraTts || "F1", 0.98);
    } catch {
      // Abaikan jika dihentikan
    } finally {
      setSedangAudio(false);
    }
  };

  // --- TAMPILAN MENU UTAMA TOEFL ITP ---
  if (!modeAktif) {
    return (
      <ScrollView
        style={[gaya.wadah, { backgroundColor: palet.latar }]}
        contentContainerStyle={gaya.isi}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[gaya.judul, { color: palet.teksUtama }]}>
          Simulasi TOEFL ITP
        </Text>
        <Text style={[gaya.subJudul, { color: palet.teksSekunder }]}>
          140 soal akademik terstandar (skala skor 310 sampai 677)
        </Text>

        <View
          style={[
            gaya.daftarGaris,
            { backgroundColor: palet.permukaan, borderColor: palet.garis, marginTop: 16 },
          ]}
        >
          {PAKET_UJIAN.map((paket, idx) => (
            <Pressable
              key={paket.mode}
              accessibilityRole="button"
              onPress={() => mulaiPaket(paket.mode, paket.durasiMenit)}
              style={[
                gaya.barisPaket,
                idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[gaya.judulPaket, { color: palet.teksUtama }]}>
                  {paket.judul}
                </Text>
                <Text style={[gaya.rincianPaket, { color: palet.teksSekunder }]}>
                  {paket.rincian}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={palet.utama} />
            </Pressable>
          ))}
        </View>

        <Text style={[gaya.judulSeksi, { color: palet.teksUtama, marginTop: 24 }]}>
          Riwayat Skor Anda
        </Text>
        {memuatRiwayat ? (
          <ActivityIndicator style={{ marginTop: 16 }} color={palet.utama} />
        ) : riwayat.length === 0 ? (
          <View
            style={[
              gaya.kotakKosong,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            <Text style={{ color: palet.teksSekunder, fontSize: 13 }}>
              Belum ada riwayat ujian. Pilih salah satu paket simulasi di atas untuk memulai.
            </Text>
          </View>
        ) : (
          <View
            style={[
              gaya.daftarGaris,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            {riwayat.slice(0, 8).map((item, idx) => (
              <View
                key={item.id}
                style={[
                  gaya.barisPaket,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[gaya.judulPaket, { color: palet.teksUtama }]}>
                    Skor {item.skorSkala} (CEFR {item.levelCefr})
                  </Text>
                  <Text style={[gaya.rincianPaket, { color: palet.teksSekunder }]}>
                    Mode {item.mode} - {item.totalSoal} soal (L:{item.benarListening} S:
                    {item.benarStructure} R:{item.benarReading})
                  </Text>
                </View>
                <Text style={{ color: palet.teksRedup, fontSize: 12 }}>
                  {item.dibuatPada.slice(0, 10)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  }

  // --- TAMPILAN HASIL SKOR TOEFL ITP ---
  if (hasilAkhir) {
    return (
      <ScrollView
        style={[gaya.wadah, { backgroundColor: palet.latar }]}
        contentContainerStyle={gaya.isi}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            gaya.kartuSkor,
            { backgroundColor: palet.permukaan, borderColor: palet.garis },
          ]}
        >
          <Text style={{ color: palet.teksSekunder, fontSize: 13, fontWeight: "600" }}>
            Estimasi Skor TOEFL ITP
          </Text>
          <Text style={[gaya.angkaSkorBesar, { color: palet.utama }]}>
            {hasilAkhir.skorSkala}
          </Text>
          <Text style={{ color: palet.sukses, fontSize: 14, fontWeight: "700" }}>
            Tingkat CEFR: {hasilAkhir.levelCefr}
          </Text>

          <View style={[gaya.rincianSkorBaris, { borderTopColor: palet.garis }]}>
            <View style={gaya.kolomSkor}>
              <Text style={[gaya.nilaiKolom, { color: palet.teksUtama }]}>
                {hasilAkhir.benarL}/{hasilAkhir.totalL}
              </Text>
              <Text style={{ color: palet.teksSekunder, fontSize: 12 }}>Listening</Text>
            </View>
            <View style={gaya.kolomSkor}>
              <Text style={[gaya.nilaiKolom, { color: palet.teksUtama }]}>
                {hasilAkhir.benarS}/{hasilAkhir.totalS}
              </Text>
              <Text style={{ color: palet.teksSekunder, fontSize: 12 }}>Structure</Text>
            </View>
            <View style={gaya.kolomSkor}>
              <Text style={[gaya.nilaiKolom, { color: palet.teksUtama }]}>
                {hasilAkhir.benarR}/{hasilAkhir.totalR}
              </Text>
              <Text style={{ color: palet.teksSekunder, fontSize: 12 }}>Reading</Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <Pressable
            onPress={() => setBukaPembahasan(!bukaPembahasan)}
            style={[
              gaya.tombolSekunderPenuh,
              { borderColor: palet.utama, backgroundColor: palet.permukaan },
            ]}
          >
            <Text style={{ color: palet.utama, fontWeight: "700", fontSize: 14 }}>
              {bukaPembahasan ? "Tutup Pembahasan" : "Lihat Pembahasan"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setModeAktif(null)}
            style={[gaya.tombolPrimerPenuh, { backgroundColor: palet.utama }]}
          >
            <Text style={{ color: palet.utamaTeks, fontWeight: "700", fontSize: 14 }}>
              Selesai
            </Text>
          </Pressable>
        </View>

        {bukaPembahasan && (
          <View style={{ marginTop: 18, gap: 12 }}>
            {daftarSoal.map((soal, idx) => {
              const dipilih = jawaban[soal.id];
              const benar = dipilih === soal.indeksBenar;
              return (
                <View
                  key={soal.id}
                  style={[
                    gaya.kartuSoal,
                    { backgroundColor: palet.permukaan, borderColor: palet.garis },
                  ]}
                >
                  <Text style={{ color: benar ? palet.sukses : palet.bahaya, fontWeight: "700", fontSize: 12 }}>
                    Soal {idx + 1} ({soal.bagian.toUpperCase()}) - {benar ? "Benar" : "Perlu Diperbaiki"}
                  </Text>
                  <Text style={[gaya.teksPertanyaan, { color: palet.teksUtama, marginTop: 6 }]}>
                    {soal.pertanyaan}
                  </Text>
                  <Text style={{ color: palet.sukses, fontSize: 13, fontWeight: "600", marginTop: 8 }}>
                    Jawaban Benar: {soal.pilihan[soal.indeksBenar]}
                  </Text>
                  <Text style={{ color: palet.teksSekunder, fontSize: 13, marginTop: 4, lineHeight: 19 }}>
                    {soal.penjelasan}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    );
  }

  // --- TAMPILAN RUANG UJIAN AKTIF ---
  const soalAktif = daftarSoal[indeksAktif];
  const wacanaAktif = soalAktif?.idWacana ? petaWacana[soalAktif.idWacana] : null;
  const jumlahTerjawab = Object.keys(jawaban).length;

  return (
    <View style={[gaya.wadah, { backgroundColor: palet.latar }]}>
      <View
        style={[
          gaya.bilahAtasUjian,
          { backgroundColor: palet.permukaan, borderBottomColor: palet.garis },
        ]}
      >
        <Pressable
          onPress={() => {
            hentikanSuaraSupertonic();
            setModeAktif(null);
          }}
          style={gaya.tombolKembaliKecil}
        >
          <Ionicons name="close" size={22} color={palet.teksUtama} />
        </Pressable>
        <Text style={{ color: palet.teksUtama, fontWeight: "700", fontSize: 14 }}>
          Soal {indeksAktif + 1} / {daftarSoal.length}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={{ color: palet.utama, fontWeight: "700", fontSize: 14 }}>
            {formatWaktu(sisaDetik)}
          </Text>
          <Pressable
            onPress={() => setBukaDaftarNomor(true)}
            style={[gaya.tombolNavNomor, { backgroundColor: palet.permukaanHalus }]}
          >
            <Ionicons name="grid-outline" size={17} color={palet.teksUtama} />
          </Pressable>
        </View>
      </View>

      {memuatSoal || !soalAktif ? (
        <ActivityIndicator style={{ marginTop: 48 }} color={palet.utama} />
      ) : (
        <ScrollView contentContainerStyle={gaya.isi}>
          <Text style={{ color: palet.utama, fontSize: 12, fontWeight: "700", marginBottom: 8 }}>
            {soalAktif.subBagian}
          </Text>

          {soalAktif.naskahAudio && (
            <View
              style={[
                gaya.kotakAudio,
                { backgroundColor: palet.utamaLembut, borderColor: palet.garis },
              ]}
            >
              <Pressable
                onPress={() =>
                  sedangAudio
                    ? hentikanSuaraSupertonic()
                    : putarAudioSoal(soalAktif.naskahAudio || "")
                }
                style={[gaya.tombolPutarAudio, { backgroundColor: palet.utama }]}
              >
                <Ionicons
                  name={sedangAudio ? "stop" : "volume-high-outline"}
                  size={18}
                  color={palet.utamaTeks}
                />
                <Text style={{ color: palet.utamaTeks, fontWeight: "700", fontSize: 14 }}>
                  {sedangAudio ? "Hentikan Audio" : "Putar Audio Listening"}
                </Text>
              </Pressable>
              <Text style={{ color: palet.teksSekunder, fontSize: 12, marginTop: 8 }}>
                Suara diputar melalui Supertonic TTS perempuan ({pengguna.suaraTts}).
              </Text>
            </View>
          )}

          {wacanaAktif && (
            <View
              style={[
                gaya.kotakWacana,
                { backgroundColor: palet.permukaan, borderColor: palet.garis },
              ]}
            >
              <Text style={{ color: palet.teksUtama, fontWeight: "700", fontSize: 15, marginBottom: 8 }}>
                {wacanaAktif.judul}
              </Text>
              <Text style={{ color: palet.teksSekunder, fontSize: 14, lineHeight: 22 }}>
                {wacanaAktif.teks}
              </Text>
            </View>
          )}

          <View
            style={[
              gaya.kartuSoal,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            <Text style={[gaya.teksPertanyaan, { color: palet.teksUtama }]}>
              {soalAktif.pertanyaan}
            </Text>

            <View style={{ marginTop: 14, gap: 9 }}>
              {soalAktif.pilihan.map((opsi, idxOpsi) => {
                const dipilih = jawaban[soalAktif.id] === idxOpsi;
                const huruf = ["A", "B", "C", "D"][idxOpsi];
                return (
                  <Pressable
                    key={idxOpsi}
                    onPress={() =>
                      setJawaban((lama) => ({ ...lama, [soalAktif.id]: idxOpsi }))
                    }
                    style={[
                      gaya.opsiJawaban,
                      {
                        borderColor: dipilih ? palet.utama : palet.garis,
                        backgroundColor: dipilih ? palet.utamaLembut : palet.latar,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: dipilih ? palet.utama : palet.teksSekunder,
                        fontWeight: "700",
                        width: 22,
                      }}
                    >
                      {huruf}.
                    </Text>
                    <Text style={{ color: palet.teksUtama, fontSize: 14, flex: 1, lineHeight: 20 }}>
                      {opsi}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={gaya.barisNavBawah}>
            <Pressable
              disabled={indeksAktif === 0}
              onPress={() => {
                hentikanSuaraSupertonic();
                setIndeksAktif((i) => Math.max(0, i - 1));
              }}
              style={[
                gaya.tombolSekunderPenuh,
                {
                  borderColor: palet.garis,
                  backgroundColor: palet.permukaan,
                  opacity: indeksAktif === 0 ? 0.45 : 1,
                },
              ]}
            >
              <Text style={{ color: palet.teksUtama, fontWeight: "600", fontSize: 14 }}>
                Sebelumnya
              </Text>
            </Pressable>

            {indeksAktif < daftarSoal.length - 1 ? (
              <Pressable
                onPress={() => {
                  hentikanSuaraSupertonic();
                  setIndeksAktif((i) => Math.min(daftarSoal.length - 1, i + 1));
                }}
                style={[gaya.tombolPrimerPenuh, { backgroundColor: palet.utama }]}
              >
                <Text style={{ color: palet.utamaTeks, fontWeight: "700", fontSize: 14 }}>
                  Berikutnya
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={selesaiUjian}
                style={[gaya.tombolPrimerPenuh, { backgroundColor: palet.sukses }]}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                  Kumpulkan ({jumlahTerjawab}/{daftarSoal.length})
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      )}

      {/* Modal Navigator Nomor Soal */}
      <Modal
        visible={bukaDaftarNomor}
        transparent
        animationType="fade"
        onRequestClose={() => setBukaDaftarNomor(false)}
      >
        <View style={gaya.lapisModal}>
          <View
            style={[
              gaya.kartuNavigator,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <Text style={{ color: palet.teksUtama, fontWeight: "700", fontSize: 15 }}>
                Daftar Soal ({jumlahTerjawab}/{daftarSoal.length} terjawab)
              </Text>
              <Pressable onPress={() => setBukaDaftarNomor(false)}>
                <Ionicons name="close" size={22} color={palet.teksUtama} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              <View style={gaya.kisiNomor}>
                {daftarSoal.map((s, idx) => {
                  const aktif = idx === indeksAktif;
                  const sudah = jawaban[s.id] !== undefined;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => {
                        hentikanSuaraSupertonic();
                        setIndeksAktif(idx);
                        setBukaDaftarNomor(false);
                      }}
                      style={[
                        gaya.kotakNomor,
                        {
                          borderColor: aktif ? palet.utama : palet.garis,
                          backgroundColor: aktif
                            ? palet.utama
                            : sudah
                            ? palet.suksesLembut
                            : palet.latar,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: aktif
                            ? palet.utamaTeks
                            : sudah
                            ? palet.sukses
                            : palet.teksUtama,
                          fontWeight: "700",
                          fontSize: 12,
                        }}
                      >
                        {idx + 1}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <Pressable
              onPress={() => {
                setBukaDaftarNomor(false);
                selesaiUjian();
              }}
              style={[gaya.tombolKumpulModal, { backgroundColor: palet.sukses }]}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                Selesaikan Ujian Sekarang
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  isi: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 32,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  judul: { fontSize: 22, fontWeight: "700", letterSpacing: -0.3 },
  subJudul: { fontSize: 13, marginTop: 4 },
  judulSeksi: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  daftarGaris: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  barisPaket: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  judulPaket: { fontSize: 15, fontWeight: "700" },
  rincianPaket: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  kotakKosong: { borderRadius: 14, borderWidth: 1, padding: 18 },
  bilahAtasUjian: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tombolKembaliKecil: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  tombolNavNomor: { width: 36, height: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  kotakAudio: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 14 },
  tombolPutarAudio: {
    minHeight: 44,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  kotakWacana: { borderRadius: 14, borderWidth: 1, padding: 15, marginBottom: 14 },
  kartuSoal: { borderRadius: 16, borderWidth: 1, padding: 16 },
  teksPertanyaan: { fontSize: 15, fontWeight: "600", lineHeight: 22 },
  opsiJawaban: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 12,
    borderWidth: 1,
    padding: 13,
  },
  barisNavBawah: { flexDirection: "row", gap: 10, marginTop: 16 },
  tombolPrimerPenuh: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tombolSekunderPenuh: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  kartuSkor: { borderRadius: 18, borderWidth: 1, padding: 22, alignItems: "center" },
  angkaSkorBesar: { fontSize: 48, fontWeight: "800", marginVertical: 6 },
  rincianSkorBaris: {
    flexDirection: "row",
    width: "100%",
    borderTopWidth: 1,
    marginTop: 18,
    paddingTop: 14,
  },
  kolomSkor: { flex: 1, alignItems: "center" },
  nilaiKolom: { fontSize: 16, fontWeight: "700" },
  lapisModal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 18,
  },
  kartuNavigator: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  kisiNomor: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  kotakNomor: {
    width: 40,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tombolKumpulModal: {
    marginTop: 14,
    minHeight: 44,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
