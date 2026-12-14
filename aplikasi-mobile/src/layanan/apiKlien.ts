import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import { Platform } from "react-native";
import bankToeflBundel from "../data/bank_toefl_140.json";
import kamusIdBundel from "../data/kamus_luring_id.json";
import katalogVideoBundel from "../data/katalog_video_240.json";
import kurikulumBundel from "../data/kurikulum_51.json";
import type {
  DetailKamus,
  EntriKamus,
  KartuKosakata,
  LevelBahasa,
  ProfilPengguna,
  ProgresUnit,
  RingkasanSemester,
  RiwayatToefl,
  SoalToefl,
  SuaraSupertonic,
  UnitKurikulum,
  VideoBelajar,
  WacanaToefl,
} from "../tipe/modelData";

// CDN publik GitHub gratis (aktif 24/7 meskipun laptop dimatikan)
export const CDN_MEDIA_PUBLIK =
  "https://cdn.jsdelivr.net/gh/hairift/CendekiaSpeak-Mobile@main/aset-media";
export const CDN_STUDIO_3D_PUBLIK =
  "https://cdn.jsdelivr.net/gh/hairift/CendekiaSpeak-Mobile@main/sela-ai-backend/static_3d";

const KUNCI_AKUN_LOKAL = "cendekiaspeak_akun_daftar_v2";
const KUNCI_SESI_EMAIL = "cendekiaspeak_sesi_email_v2";
const KUNCI_DATA_USER = "cendekiaspeak_data_user_v2_";
const KUNCI_SERVER = "cendekiaspeak_url_server";
const KUNCI_TEMA = "cendekiaspeak_mode_tema";

interface CatatanAkunLokal {
  id: number;
  nama: string;
  email: string;
  sandiHash: string;
  programStudi: string;
  levelBahasa: LevelBahasa;
  targetMenit: number;
  suaraTts: SuaraSupertonic;
  dibuatPada: string;
}

interface DataBelajarLokal {
  progresUnit: Record<string, ProgresUnit>;
  riwayatToefl: RiwayatToefl[];
  kartuKosakata: KartuKosakata[];
  aktivitasHarian: Record<string, number>;
}

const DATA_KOSONG: DataBelajarLokal = {
  progresUnit: {},
  riwayatToefl: [],
  kartuKosakata: [],
  aktivitasHarian: {},
};

// Pada pratinjau Web lokal, deteksi server opsional di port 51000; pada Android APK berjalan mandiri all-in-one
function tentukanServerBawaan(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const host = window.location.hostname || "127.0.0.1";
    if (host === "127.0.0.1" || host === "localhost") {
      return `http://${host}:51000`;
    }
  }
  return "";
}

let urlServerSaatIni = tentukanServerBawaan();
let emailAktifSaatIni: string | null = null;
let audioNativeAktif: Audio.Sound | null = null;
let audioWebAktif: HTMLAudioElement | null = null;

// Hash deterministik ringan untuk penyimpanan sandi lokal di perangkat
function hashSandiLokal(email: string, kataSandi: string): string {
  const bahan = `ucic_cs_2026::${email.toLowerCase()}::${kataSandi}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < bahan.length; i += 1) {
    const ch = bahan.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

function tanggalHariIni(): string {
  return new Date().toISOString().slice(0, 10);
}

async function muatDaftarAkun(): Promise<CatatanAkunLokal[]> {
  const mentah = await AsyncStorage.getItem(KUNCI_AKUN_LOKAL);
  if (!mentah) return [];
  try {
    const parsed = JSON.parse(mentah);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function simpanDaftarAkun(daftar: CatatanAkunLokal[]): Promise<void> {
  await AsyncStorage.setItem(KUNCI_AKUN_LOKAL, JSON.stringify(daftar));
}

async function muatDataBelajar(email: string): Promise<DataBelajarLokal> {
  const mentah = await AsyncStorage.getItem(`${KUNCI_DATA_USER}${email}`);
  if (!mentah) {
    return {
      progresUnit: {},
      riwayatToefl: [],
      kartuKosakata: [],
      aktivitasHarian: { [tanggalHariIni()]: 5 },
    };
  }
  try {
    return { ...DATA_KOSONG, ...JSON.parse(mentah) };
  } catch {
    return { ...DATA_KOSONG };
  }
}

async function simpanDataBelajar(email: string, data: DataBelajarLokal): Promise<void> {
  await AsyncStorage.setItem(`${KUNCI_DATA_USER}${email}`, JSON.stringify(data));
}

function susunProfil(akun: CatatanAkunLokal, data: DataBelajarLokal): ProfilPengguna {
  const unitSelesai = Object.values(data.progresUnit).filter((p) => p.selesai).length;
  const skorDaftar = data.riwayatToefl.map((r) => r.skorSkala);
  const skorTertinggi = skorDaftar.length > 0 ? Math.max(...skorDaftar) : 0;
  const skorRata =
    skorDaftar.length > 0
      ? Math.round(skorDaftar.reduce((a, b) => a + b, 0) / skorDaftar.length)
      : 0;

  let beruntun = 0;
  const hariCek = new Date();
  while (true) {
    const kunci = hariCek.toISOString().slice(0, 10);
    if (data.aktivitasHarian[kunci]) {
      beruntun += 1;
      hariCek.setDate(hariCek.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    id: akun.id,
    nama: akun.nama,
    email: akun.email,
    programStudi: akun.programStudi,
    universitas: "Universitas Catur Insan Cendekia",
    levelBahasa: akun.levelBahasa,
    targetMenit: akun.targetMenit,
    suaraTts: akun.suaraTts,
    dibuatPada: akun.dibuatPada,
    statistik: {
      unitSelesai,
      totalUnit: 51,
      kartuKosakata: data.kartuKosakata.length,
      sesiToefl: data.riwayatToefl.length,
      skorToeflTertinggi: skorTertinggi,
      skorToeflRata: skorRata,
      beruntunHari: Math.max(1, beruntun),
      menitHariIni: data.aktivitasHarian[tanggalHariIni()] || 5,
    },
  };
}

export async function muatPengaturanLokal(): Promise<{
  token: string | null;
  urlServer: string;
  tema: "terang" | "gelap";
}> {
  const [email, server, tema] = await Promise.all([
    AsyncStorage.getItem(KUNCI_SESI_EMAIL),
    AsyncStorage.getItem(KUNCI_SERVER),
    AsyncStorage.getItem(KUNCI_TEMA),
  ]);
  emailAktifSaatIni = email;
  if (server && server.startsWith("http")) {
    urlServerSaatIni = server.replace(/\/$/, "");
  }
  return {
    token: emailAktifSaatIni,
    urlServer: urlServerSaatIni,
    tema: tema === "gelap" ? "gelap" : "terang",
  };
}

export function ambilUrlServer(): string {
  return urlServerSaatIni;
}

export function ambilUrlMedia(jalurMedia: string): string {
  if (!jalurMedia) return "";
  if (jalurMedia.startsWith("http")) return jalurMedia;
  const bersih = jalurMedia.replace(/^\/media\//, "");
  if (urlServerSaatIni) {
    return `${urlServerSaatIni}/media/${bersih}`;
  }
  return `${CDN_MEDIA_PUBLIK}/${bersih}`;
}

export async function simpanUrlServer(urlBaru: string): Promise<string> {
  const bersih = urlBaru.trim().replace(/\/$/, "");
  urlServerSaatIni = bersih;
  if (bersih) {
    await AsyncStorage.setItem(KUNCI_SERVER, bersih);
  } else {
    await AsyncStorage.removeItem(KUNCI_SERVER);
  }
  return urlServerSaatIni;
}

export async function simpanToken(email: string | null): Promise<void> {
  emailAktifSaatIni = email;
  if (email) {
    await AsyncStorage.setItem(KUNCI_SESI_EMAIL, email);
  } else {
    await AsyncStorage.removeItem(KUNCI_SESI_EMAIL);
  }
}

export async function simpanModeTema(mode: "terang" | "gelap"): Promise<void> {
  await AsyncStorage.setItem(KUNCI_TEMA, mode);
}

// --- Autentikasi & Profil 100% All-in-One di Perangkat (Bekerja Tanpa Laptop) ---

export async function daftarAkunBaru(payload: {
  nama: string;
  email: string;
  kataSandi: string;
  programStudi: string;
  levelBahasa: LevelBahasa;
}): Promise<{ token: string; pengguna: ProfilPengguna }> {
  const nama = payload.nama.trim();
  const email = payload.email.trim().toLowerCase();
  const kataSandi = payload.kataSandi;

  if (nama.length < 2) throw new Error("Nama lengkap minimal 2 karakter.");
  if (!email.includes("@") || !email.split("@")[1]?.includes(".")) {
    throw new Error("Masukkan alamat email yang valid.");
  }
  if (kataSandi.length < 6) throw new Error("Kata sandi minimal 6 karakter.");

  const daftar = await muatDaftarAkun();
  if (daftar.some((a) => a.email === email)) {
    throw new Error("Email sudah terdaftar di perangkat ini. Silakan masuk.");
  }

  const akunBaru: CatatanAkunLokal = {
    id: Date.now(),
    nama,
    email,
    sandiHash: hashSandiLokal(email, kataSandi),
    programStudi: payload.programStudi.trim() || "Lintas Fakultas",
    levelBahasa: payload.levelBahasa || "menengah",
    targetMenit: 20,
    suaraTts: "F1",
    dibuatPada: new Date().toISOString(),
  };

  daftar.push(akunBaru);
  await simpanDaftarAkun(daftar);
  const dataAwal = await muatDataBelajar(email);
  dataAwal.aktivitasHarian[tanggalHariIni()] = 5;
  await simpanDataBelajar(email, dataAwal);
  await simpanToken(email);

  return { token: email, pengguna: susunProfil(akunBaru, dataAwal) };
}

export async function masukAkun(payload: {
  email: string;
  kataSandi: string;
}): Promise<{ token: string; pengguna: ProfilPengguna }> {
  const email = payload.email.trim().toLowerCase();
  const daftar = await muatDaftarAkun();
  const akun = daftar.find((a) => a.email === email);
  if (!akun || akun.sandiHash !== hashSandiLokal(email, payload.kataSandi)) {
    throw new Error("Email atau kata sandi belum cocok. Jika pengguna baru, pilih tab Daftar Akun.");
  }
  await simpanToken(email);
  const data = await muatDataBelajar(email);
  return { token: email, pengguna: susunProfil(akun, data) };
}

export async function ambilProfilAktif(): Promise<ProfilPengguna> {
  if (!emailAktifSaatIni) throw new Error("Belum masuk akun.");
  const daftar = await muatDaftarAkun();
  const akun = daftar.find((a) => a.email === emailAktifSaatIni);
  if (!akun) throw new Error("Akun tidak ditemukan.");
  const data = await muatDataBelajar(akun.email);
  return susunProfil(akun, data);
}

export async function perbaruiProfilPengguna(payload: {
  nama?: string;
  programStudi?: string;
  levelBahasa?: LevelBahasa;
  targetMenit?: number;
  suaraTts?: SuaraSupertonic;
}): Promise<ProfilPengguna> {
  if (!emailAktifSaatIni) throw new Error("Sesi tidak aktif.");
  const daftar = await muatDaftarAkun();
  const idx = daftar.findIndex((a) => a.email === emailAktifSaatIni);
  if (idx < 0) throw new Error("Akun tidak ditemukan.");

  const lama = daftar[idx];
  daftar[idx] = {
    ...lama,
    nama: payload.nama?.trim() || lama.nama,
    programStudi: payload.programStudi?.trim() || lama.programStudi,
    levelBahasa: payload.levelBahasa || lama.levelBahasa,
    targetMenit: payload.targetMenit || lama.targetMenit,
    suaraTts: payload.suaraTts || lama.suaraTts,
  };
  await simpanDaftarAkun(daftar);
  const data = await muatDataBelajar(lama.email);
  return susunProfil(daftar[idx], data);
}

// --- Kurikulum 51 Unit (Bundel Langsung 0ms, Tanpa Laptop) ---

export async function ambilKurikulum(parameter?: {
  semester?: number | null;
  level?: string;
  q?: string;
}): Promise<{
  totalUnit: number;
  ringkasanSemester: RingkasanSemester[];
  unit: UnitKurikulum[];
}> {
  const sumber = kurikulumBundel as unknown as {
    ringkasanSemester: RingkasanSemester[];
    unit: UnitKurikulum[];
  };
  const kueri = (parameter?.q || "").trim().toLowerCase();
  let unit = sumber.unit;
  if (parameter?.semester) {
    unit = unit.filter((u) => u.semester === parameter.semester);
  }
  if (parameter?.level && parameter.level !== "semua") {
    unit = unit.filter((u) => u.level === parameter.level);
  }
  if (kueri) {
    unit = unit.filter((u) =>
      `${u.judul} ${u.topik} ${u.fokusGrammar} ${u.ringkasan}`.toLowerCase().includes(kueri)
    );
  }
  return {
    totalUnit: sumber.unit.length,
    ringkasanSemester: sumber.ringkasanSemester,
    unit,
  };
}

export async function ambilProgresUnit(): Promise<ProgresUnit[]> {
  if (!emailAktifSaatIni) return [];
  const data = await muatDataBelajar(emailAktifSaatIni);
  return Object.values(data.progresUnit);
}

export async function simpanProgresUnit(
  slugUnit: string,
  skorKuis: number,
  menitBelajar = 10
): Promise<ProfilPengguna> {
  if (!emailAktifSaatIni) throw new Error("Perlu masuk akun.");
  const data = await muatDataBelajar(emailAktifSaatIni);
  const skorLama = data.progresUnit[slugUnit]?.skorKuis || 0;
  data.progresUnit[slugUnit] = {
    slugUnit,
    selesai: true,
    skorKuis: Math.max(skorLama, skorKuis),
    diperbaruiPada: new Date().toISOString(),
  };
  const hari = tanggalHariIni();
  data.aktivitasHarian[hari] = (data.aktivitasHarian[hari] || 0) + menitBelajar;
  await simpanDataBelajar(emailAktifSaatIni, data);
  return ambilProfilAktif();
}

// --- Katalog 362 Video Terverifikasi (Bundel Langsung 0ms, Tanpa Laptop) ---

export async function ambilKatalogVideo(parameter?: {
  q?: string;
  level?: string;
  kategori?: string;
  sumber?: string;
  halaman?: number;
  batas?: number;
}): Promise<{
  totalSemua: number;
  totalCocok: number;
  halaman: number;
  totalHalaman: number;
  kategoriTersedia: string[];
  video: VideoBelajar[];
}> {
  const semua = katalogVideoBundel as unknown as VideoBelajar[];
  const kueri = (parameter?.q || "").trim().toLowerCase();
  const level = (parameter?.level || "semua").toLowerCase();
  const sumber = (parameter?.sumber || "semua").toLowerCase();
  const halaman = Math.max(1, parameter?.halaman || 1);
  const batas = Math.max(6, Math.min(60, parameter?.batas || 20));

  let terfilter = semua;
  if (level !== "semua") {
    terfilter = terfilter.filter((v) => v.level === level);
  }
  if (sumber === "lokal") {
    terfilter = terfilter.filter((v) => !v.youtubeId);
  } else if (sumber === "youtube") {
    terfilter = terfilter.filter((v) => Boolean(v.youtubeId));
  }
  if (kueri) {
    terfilter = terfilter.filter((v) =>
      `${v.judul} ${v.filmSumber} ${v.fokusMateri} ${v.deskripsi}`.toLowerCase().includes(kueri)
    );
  }

  const totalCocok = terfilter.length;
  const totalHalaman = Math.max(1, Math.ceil(totalCocok / batas));
  const mulai = (halaman - 1) * batas;

  return {
    totalSemua: semua.length,
    totalCocok,
    halaman,
    totalHalaman,
    kategoriTersedia: Array.from(new Set(semua.map((v) => v.kategori))).sort(),
    video: terfilter.slice(mulai, mulai + batas),
  };
}

// --- Kamus 645.534+ Kata (1.542 Arti Indonesia Bundel + Datamuse & Free Dictionary Online) ---

const PETA_KAMUS_ID = kamusIdBundel as unknown as Record<string, [string, string, string]>;
const DAFTAR_KATA_ID_URUT = Object.keys(PETA_KAMUS_ID).sort();

function konversiEntriKamus(kata: string): EntriKamus {
  const info = PETA_KAMUS_ID[kata.toLowerCase()];
  return {
    kata,
    artiId: info ? info[0] || "" : "",
    kelasKata: info ? info[1] || "" : "",
    contoh: info ? info[2] || "" : "",
    adaArtiLokal: Boolean(info && info[0]),
  };
}

export async function jelajahKamus(parameter?: {
  q?: string;
  huruf?: string;
  halaman?: number;
  batas?: number;
}): Promise<{
  totalLeksikon: number;
  totalTerjemahanLokal: number;
  totalCocok: number;
  halaman: number;
  totalHalaman: number;
  entri: EntriKamus[];
}> {
  const kueri = (parameter?.q || "").trim().toLowerCase();
  const huruf = (parameter?.huruf || "").trim().toLowerCase();
  const halaman = Math.max(1, parameter?.halaman || 1);
  const batas = Math.max(10, Math.min(60, parameter?.batas || 30));

  // Jika server Sela lokal opsional aktif, pakai leksikon penuh 645.534 dari server
  if (urlServerSaatIni) {
    try {
      const qs = new URLSearchParams();
      if (kueri) qs.set("q", kueri);
      if (huruf) qs.set("huruf", huruf);
      qs.set("halaman", String(halaman));
      qs.set("batas", String(batas));
      const resp = await fetch(`${urlServerSaatIni}/api/kamus/jelajah?${qs.toString()}`);
      if (resp.ok) return await resp.json();
    } catch {}
  }

  // Mode All-in-One (tanpa laptop): cocokkan 1.542 kamus EN-ID lokal + perkaya 600rb+ kata dari Datamuse API gratis
  let hasilKata: string[] = [];
  if (kueri) {
    hasilKata = DAFTAR_KATA_ID_URUT.filter((k) => k.startsWith(kueri) || k.includes(kueri));
    try {
      const resp = await fetch(
        `https://api.datamuse.com/words?sp=${encodeURIComponent(kueri)}*&max=40`
      );
      if (resp.ok) {
        const dm: Array<{ word: string }> = await resp.json();
        const setLokal = new Set(hasilKata);
        for (const item of dm) {
          if (item.word && !setLokal.has(item.word)) {
            hasilKata.push(item.word);
            setLokal.add(item.word);
          }
        }
      }
    } catch {}
  } else if (huruf) {
    hasilKata = DAFTAR_KATA_ID_URUT.filter((k) => k.startsWith(huruf));
    if (hasilKata.length < batas) {
      try {
        const resp = await fetch(
          `https://api.datamuse.com/words?sp=${encodeURIComponent(huruf)}*&max=50`
        );
        if (resp.ok) {
          const dm: Array<{ word: string }> = await resp.json();
          const setLokal = new Set(hasilKata);
          for (const item of dm) {
            if (item.word && !setLokal.has(item.word)) {
              hasilKata.push(item.word);
              setLokal.add(item.word);
            }
          }
        }
      } catch {}
    }
  } else {
    hasilKata = DAFTAR_KATA_ID_URUT;
  }

  const totalCocok = kueri || huruf ? hasilKata.length : 645534;
  const totalHalaman = Math.max(1, Math.ceil(hasilKata.length / batas));
  const mulai = (halaman - 1) * batas;

  return {
    totalLeksikon: 645534,
    totalTerjemahanLokal: DAFTAR_KATA_ID_URUT.length,
    totalCocok,
    halaman,
    totalHalaman,
    entri: hasilKata.slice(mulai, mulai + batas).map(konversiEntriKamus),
  };
}

export async function ambilDetailKata(kata: string): Promise<DetailKamus> {
  const bersih = kata.trim().toLowerCase();
  const infoLokal = PETA_KAMUS_ID[bersih];
  const hasil: DetailKamus = {
    kata: bersih,
    terdaftarDiLeksikon: true,
    artiId: infoLokal ? infoLokal[0] || "" : "",
    fonetik: "",
    definisi: infoLokal
      ? [{ kelasKata: infoLokal[1] || "umum", makna: infoLokal[0] || "", contoh: infoLokal[2] || "" }]
      : [],
    sinonim: [],
  };

  try {
    const resp = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(bersih)}`
    );
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data) && data[0]) {
        const pertama = data[0];
        hasil.fonetik =
          pertama.phonetic ||
          (pertama.phonetics || []).find((p: { text?: string }) => p.text)?.text ||
          "";
        const sin: string[] = [];
        for (const m of (pertama.meanings || []).slice(0, 3)) {
          for (const d of (m.definitions || []).slice(0, 2)) {
            hasil.definisi.push({
              kelasKata: m.partOfSpeech || "",
              makna: d.definition || "",
              contoh: d.example || "",
            });
          }
          if (Array.isArray(m.synonyms)) sin.push(...m.synonyms.slice(0, 4));
        }
        hasil.sinonim = Array.from(new Set(sin)).slice(0, 8);
      }
    }
  } catch {}

  return hasil;
}

export async function ambilKartuKosakata(): Promise<KartuKosakata[]> {
  if (!emailAktifSaatIni) return [];
  const data = await muatDataBelajar(emailAktifSaatIni);
  return data.kartuKosakata;
}

export async function simpanKartuKosakata(
  kata: string,
  artiId: string,
  contoh = ""
): Promise<void> {
  if (!emailAktifSaatIni) return;
  const data = await muatDataBelajar(emailAktifSaatIni);
  const bersih = kata.trim().toLowerCase();
  const sisa = data.kartuKosakata.filter((k) => k.kata.toLowerCase() !== bersih);
  sisa.unshift({
    id: Date.now(),
    kata: bersih,
    artiId,
    contoh,
    statusHafal: "dipelajari",
    dibuatPada: new Date().toISOString(),
  });
  data.kartuKosakata = sisa.slice(0, 250);
  await simpanDataBelajar(emailAktifSaatIni, data);
}

export async function hapusKartuKosakata(kata: string): Promise<void> {
  if (!emailAktifSaatIni) return;
  const data = await muatDataBelajar(emailAktifSaatIni);
  const bersih = kata.trim().toLowerCase();
  data.kartuKosakata = data.kartuKosakata.filter((k) => k.kata.toLowerCase() !== bersih);
  await simpanDataBelajar(emailAktifSaatIni, data);
}

// --- Bank 140 Soal TOEFL ITP (Bundel Langsung 0ms, Tanpa Laptop) ---

export async function ambilBankToefl(
  mode: "penuh" | "diagnostik" | "listening" | "structure" | "reading"
): Promise<{
  mode: string;
  totalSoal: number;
  wacana: WacanaToefl[];
  soal: SoalToefl[];
}> {
  const bank = bankToeflBundel as unknown as {
    wacana: WacanaToefl[];
    soal: SoalToefl[];
  };
  let soal = bank.soal;
  if (mode === "listening") {
    soal = soal.filter((s) => s.bagian === "listening");
  } else if (mode === "structure") {
    soal = soal.filter((s) => s.bagian === "structure");
  } else if (mode === "reading") {
    soal = soal.filter((s) => s.bagian === "reading");
  } else if (mode === "diagnostik") {
    soal = [
      ...soal.filter((s) => s.bagian === "listening").slice(0, 10),
      ...soal.filter((s) => s.bagian === "structure").slice(0, 10),
      ...soal.filter((s) => s.bagian === "reading").slice(0, 10),
    ];
  }
  return { mode, totalSoal: soal.length, wacana: bank.wacana, soal };
}

export async function ambilRiwayatToefl(): Promise<RiwayatToefl[]> {
  if (!emailAktifSaatIni) return [];
  const data = await muatDataBelajar(emailAktifSaatIni);
  return data.riwayatToefl;
}

export async function simpanHasilToefl(payload: {
  mode: string;
  benarListening: number;
  benarStructure: number;
  benarReading: number;
  totalSoal: number;
  skorSkala: number;
  levelCefr: string;
  durasiDetik: number;
}): Promise<ProfilPengguna> {
  if (!emailAktifSaatIni) throw new Error("Perlu masuk akun.");
  const data = await muatDataBelajar(emailAktifSaatIni);
  data.riwayatToefl.unshift({
    id: Date.now(),
    ...payload,
    dibuatPada: new Date().toISOString(),
  });
  data.riwayatToefl = data.riwayatToefl.slice(0, 30);
  const hari = tanggalHariIni();
  data.aktivitasHarian[hari] =
    (data.aktivitasHarian[hari] || 0) + Math.max(5, Math.floor(payload.durasiDetik / 60));
  await simpanDataBelajar(emailAktifSaatIni, data);
  return ambilProfilAktif();
}

// --- Pemutar Suara TTS Perempuan Lintas Platform (All-in-One Android + Supertonic Opsional) ---

export function hentikanSuaraSupertonic(): void {
  Speech.stop();
  if (Platform.OS === "web" && typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
  if (audioWebAktif) {
    try {
      audioWebAktif.pause();
      audioWebAktif.src = "";
    } catch {}
    audioWebAktif = null;
  }
  if (audioNativeAktif) {
    const aktif = audioNativeAktif;
    audioNativeAktif = null;
    aktif.stopAsync().then(() => aktif.unloadAsync()).catch(() => {});
  }
}

export async function putarSuaraSupertonic(
  teks: string,
  suara: SuaraSupertonic = "F1",
  kecepatan = 1.0
): Promise<void> {
  const teksBersih = teks.trim().slice(0, 850);
  if (!teksBersih) return;
  hentikanSuaraSupertonic();

  // Jika server Supertonic ONNX opsional dikonfigurasi, prioritaskan suara Supertonic F1-F5
  if (urlServerSaatIni) {
    const urlAudio =
      `${urlServerSaatIni}/api/tts?text=${encodeURIComponent(teksBersih)}` +
      `&voice=${encodeURIComponent(suara)}&lang=en&speed=${kecepatan}`;
    try {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        await new Promise<void>((selesai, gagal) => {
          const elemen = new window.Audio(urlAudio);
          audioWebAktif = elemen;
          elemen.onended = () => selesai();
          elemen.onerror = () => gagal(new Error("Fallback TTS"));
          elemen.play().catch(gagal);
        });
        return;
      } else {
        const { sound } = await Audio.Sound.createAsync(
          { uri: urlAudio },
          { shouldPlay: true }
        );
        audioNativeAktif = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if ("didJustFinish" in status && status.didJustFinish) {
            sound.unloadAsync().catch(() => {});
            if (audioNativeAktif === sound) audioNativeAktif = null;
          }
        });
        return;
      }
    } catch {
      // Lanjut ke suara native bawaan perangkat agar tetap bunyi meski laptop mati
    }
  }

  // Mode All-in-One Android / iOS: gunakan suara Inggris perempuan bawaan perangkat (expo-speech)
  const nadaPerSuara: Record<SuaraSupertonic, number> = {
    F1: 1.04,
    F2: 1.0,
    F3: 1.08,
    F4: 0.96,
    F5: 1.1,
  };
  await new Promise<void>((selesai) => {
    Speech.speak(teksBersih, {
      language: "en-US",
      rate: Math.max(0.75, Math.min(1.25, kecepatan)),
      pitch: nadaPerSuara[suara] || 1.04,
      onDone: () => selesai(),
      onStopped: () => selesai(),
      onError: () => selesai(),
    });
  });
}
