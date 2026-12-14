import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import { Platform } from "react-native";
import type {
  DetailKamus,
  EntriKamus,
  KartuKosakata,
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

const KUNCI_TOKEN = "cendekiaspeak_token_sesi";
const KUNCI_SERVER = "cendekiaspeak_url_server";
const KUNCI_TEMA = "cendekiaspeak_mode_tema";

// Alamat bawaan backend Sela AI (dapat diubah ke IP LAN laptop di menu Profil untuk HP fisik)
function tentukanServerBawaan(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const host = window.location.hostname || "127.0.0.1";
    return `http://${host}:51000`;
  }
  if (Platform.OS === "android") {
    return "http://10.0.2.2:51000";
  }
  return "http://127.0.0.1:51000";
}

let urlServerSaatIni = tentukanServerBawaan();
let tokenSaatIni: string | null = null;
let audioNativeAktif: Audio.Sound | null = null;
let audioWebAktif: HTMLAudioElement | null = null;

export async function muatPengaturanLokal(): Promise<{
  token: string | null;
  urlServer: string;
  tema: "terang" | "gelap";
}> {
  const [token, server, tema] = await Promise.all([
    AsyncStorage.getItem(KUNCI_TOKEN),
    AsyncStorage.getItem(KUNCI_SERVER),
    AsyncStorage.getItem(KUNCI_TEMA),
  ]);
  tokenSaatIni = token;
  if (server && server.startsWith("http")) {
    urlServerSaatIni = server.replace(/\/$/, "");
  }
  return {
    token: tokenSaatIni,
    urlServer: urlServerSaatIni,
    tema: tema === "gelap" ? "gelap" : "terang",
  };
}

export function ambilUrlServer(): string {
  return urlServerSaatIni;
}

export async function simpanUrlServer(urlBaru: string): Promise<string> {
  const bersih = urlBaru.trim().replace(/\/$/, "");
  urlServerSaatIni = bersih || tentukanServerBawaan();
  await AsyncStorage.setItem(KUNCI_SERVER, urlServerSaatIni);
  return urlServerSaatIni;
}

export async function simpanToken(token: string | null): Promise<void> {
  tokenSaatIni = token;
  if (token) {
    await AsyncStorage.setItem(KUNCI_TOKEN, token);
  } else {
    await AsyncStorage.removeItem(KUNCI_TOKEN);
  }
}

export async function simpanModeTema(mode: "terang" | "gelap"): Promise<void> {
  await AsyncStorage.setItem(KUNCI_TEMA, mode);
}

async function kirimPermintaan<T>(
  jalur: string,
  opsi: RequestInit = {}
): Promise<T> {
  const header: Record<string, string> = {
    "Content-Type": "application/json",
    ...((opsi.headers as Record<string, string>) || {}),
  };
  if (tokenSaatIni) {
    header.Authorization = `Bearer ${tokenSaatIni}`;
  }

  const respon = await fetch(`${urlServerSaatIni}${jalur}`, {
    ...opsi,
    headers: header,
  });

  const data = await respon.json().catch(() => ({}));
  if (!respon.ok) {
    throw new Error(data.pesan || `Permintaan gagal (${respon.status})`);
  }
  return data as T;
}

// --- Autentikasi & Profil ---

export async function daftarAkunBaru(payload: {
  nama: string;
  email: string;
  kataSandi: string;
  programStudi: string;
  levelBahasa: "pemula" | "menengah" | "lanjutan";
}): Promise<{ token: string; pengguna: ProfilPengguna }> {
  const hasil = await kirimPermintaan<{ token: string; pengguna: ProfilPengguna }>(
    "/api/auth/daftar",
    { method: "POST", body: JSON.stringify(payload) }
  );
  await simpanToken(hasil.token);
  return hasil;
}

export async function masukAkun(payload: {
  email: string;
  kataSandi: string;
}): Promise<{ token: string; pengguna: ProfilPengguna }> {
  const hasil = await kirimPermintaan<{ token: string; pengguna: ProfilPengguna }>(
    "/api/auth/masuk",
    { method: "POST", body: JSON.stringify(payload) }
  );
  await simpanToken(hasil.token);
  return hasil;
}

export async function ambilProfilAktif(): Promise<ProfilPengguna> {
  const hasil = await kirimPermintaan<{ pengguna: ProfilPengguna }>("/api/auth/profil");
  return hasil.pengguna;
}

export async function perbaruiProfilPengguna(payload: {
  nama?: string;
  programStudi?: string;
  levelBahasa?: "pemula" | "menengah" | "lanjutan";
  targetMenit?: number;
  suaraTts?: SuaraSupertonic;
}): Promise<ProfilPengguna> {
  const hasil = await kirimPermintaan<{ pengguna: ProfilPengguna }>("/api/auth/profil", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return hasil.pengguna;
}

// --- Kurikulum & Progres ---

export async function ambilKurikulum(parameter?: {
  semester?: number | null;
  level?: string;
  q?: string;
}): Promise<{
  totalUnit: number;
  ringkasanSemester: RingkasanSemester[];
  unit: UnitKurikulum[];
}> {
  const qs = new URLSearchParams();
  if (parameter?.semester) qs.set("semester", String(parameter.semester));
  if (parameter?.level && parameter.level !== "semua") qs.set("level", parameter.level);
  if (parameter?.q) qs.set("q", parameter.q);
  const ekor = qs.toString() ? `?${qs.toString()}` : "";
  return kirimPermintaan(`/api/kurikulum${ekor}`);
}

export async function ambilProgresUnit(): Promise<ProgresUnit[]> {
  const hasil = await kirimPermintaan<{ progres: ProgresUnit[] }>("/api/progres");
  return hasil.progres;
}

export async function simpanProgresUnit(
  slugUnit: string,
  skorKuis: number,
  menitBelajar = 10
): Promise<ProfilPengguna> {
  const hasil = await kirimPermintaan<{ pengguna: ProfilPengguna }>("/api/progres", {
    method: "POST",
    body: JSON.stringify({ slugUnit, skorKuis, menitBelajar }),
  });
  return hasil.pengguna;
}

// --- Katalog Video (240+ Video) ---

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
  const qs = new URLSearchParams();
  if (parameter?.q) qs.set("q", parameter.q);
  if (parameter?.level && parameter.level !== "semua") qs.set("level", parameter.level);
  if (parameter?.kategori && parameter.kategori !== "semua") qs.set("kategori", parameter.kategori);
  if (parameter?.sumber && parameter.sumber !== "semua") qs.set("sumber", parameter.sumber);
  if (parameter?.halaman) qs.set("halaman", String(parameter.halaman));
  if (parameter?.batas) qs.set("batas", String(parameter.batas));
  const ekor = qs.toString() ? `?${qs.toString()}` : "";
  return kirimPermintaan(`/api/video${ekor}`);
}

// --- Kamus 645.534+ Kata & Kartu Kosakata ---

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
  const qs = new URLSearchParams();
  if (parameter?.q) qs.set("q", parameter.q);
  if (parameter?.huruf) qs.set("huruf", parameter.huruf);
  if (parameter?.halaman) qs.set("halaman", String(parameter.halaman));
  if (parameter?.batas) qs.set("batas", String(parameter.batas));
  const ekor = qs.toString() ? `?${qs.toString()}` : "";
  return kirimPermintaan(`/api/kamus/jelajah${ekor}`);
}

export async function ambilDetailKata(kata: string): Promise<DetailKamus> {
  return kirimPermintaan(`/api/kamus/detail?kata=${encodeURIComponent(kata)}`);
}

export async function ambilKartuKosakata(): Promise<KartuKosakata[]> {
  const hasil = await kirimPermintaan<{ kartu: KartuKosakata[] }>("/api/kosakata/kartu");
  return hasil.kartu;
}

export async function simpanKartuKosakata(
  kata: string,
  artiId: string,
  contoh = ""
): Promise<void> {
  await kirimPermintaan("/api/kosakata/kartu", {
    method: "POST",
    body: JSON.stringify({ kata, artiId, contoh }),
  });
}

export async function hapusKartuKosakata(kata: string): Promise<void> {
  await kirimPermintaan(`/api/kosakata/kartu/${encodeURIComponent(kata)}`, {
    method: "DELETE",
  });
}

// --- Simulasi TOEFL ITP (140 Soal) ---

export async function ambilBankToefl(
  mode: "penuh" | "diagnostik" | "listening" | "structure" | "reading"
): Promise<{
  mode: string;
  totalSoal: number;
  wacana: WacanaToefl[];
  soal: SoalToefl[];
}> {
  return kirimPermintaan(`/api/toefl/bank?mode=${encodeURIComponent(mode)}`);
}

export async function ambilRiwayatToefl(): Promise<RiwayatToefl[]> {
  const hasil = await kirimPermintaan<{ riwayat: RiwayatToefl[] }>("/api/toefl/riwayat");
  return hasil.riwayat;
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
  const hasil = await kirimPermintaan<{ pengguna: ProfilPengguna }>("/api/toefl/simpan", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return hasil.pengguna;
}

// --- Pemutar Suara Supertonic Female TTS (F1-F5) Lintas Platform ---

export function hentikanSuaraSupertonic(): void {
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

  const urlAudio =
    `${urlServerSaatIni}/api/tts?text=${encodeURIComponent(teksBersih)}` +
    `&voice=${encodeURIComponent(suara)}&lang=en&speed=${kecepatan}`;

  if (Platform.OS === "web" && typeof window !== "undefined") {
    await new Promise<void>((selesai, gagal) => {
      const elemen = new window.Audio(urlAudio);
      audioWebAktif = elemen;
      elemen.onended = () => selesai();
      elemen.onerror = () => gagal(new Error("Gagal memutar audio Supertonic TTS."));
      elemen.play().catch(gagal);
    });
    return;
  }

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
}
