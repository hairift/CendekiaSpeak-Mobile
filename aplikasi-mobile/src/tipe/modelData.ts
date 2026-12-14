// Definisi tipe data utama aplikasi mobile CendekiaSpeak

export type LevelBahasa = "pemula" | "menengah" | "lanjutan";
export type SuaraSupertonic = "F1" | "F2" | "F3" | "F4" | "F5";

export interface StatistikPengguna {
  unitSelesai: number;
  totalUnit: number;
  kartuKosakata: number;
  sesiToefl: number;
  skorToeflTertinggi: number;
  skorToeflRata: number;
  beruntunHari: number;
  menitHariIni: number;
}

export interface ProfilPengguna {
  id: number;
  nama: string;
  email: string;
  programStudi: string;
  universitas: string;
  levelBahasa: LevelBahasa;
  targetMenit: number;
  suaraTts: SuaraSupertonic;
  dibuatPada: string;
  statistik: StatistikPengguna;
}

export interface RingkasanSemester {
  semester: number;
  judul: string;
  rentang: string;
  filePdf: string | null;
  jumlahUnit: number;
  deskripsi: string;
}

export interface KosakataUnit {
  kata: string;
  arti: string;
  contoh?: string;
}

export interface SoalKuisUnit {
  pertanyaan: string;
  pilihan: string[];
  indeksBenar: number;
  penjelasan?: string;
}

export interface UnitKurikulum {
  slug: string;
  semester: number;
  urutan: number;
  judul: string;
  topik: string;
  level: LevelBahasa;
  cefr?: string;
  fokusGrammar: string;
  ringkasan: string;
  bidangIlmu?: string;
  teksBacaan?: string;
  terjemahanBacaan?: string;
  kosakataKunci?: KosakataUnit[];
  latihanKuis?: SoalKuisUnit[];
  materiInti?: string[];
}

export interface ProgresUnit {
  slugUnit: string;
  selesai: boolean;
  skorKuis: number;
  diperbaruiPada: string;
}

export interface BarisSubtitel {
  mulai: number;
  selesai: number;
  inggris: string;
  indonesia: string;
}

export interface VideoBelajar {
  id: string;
  judul: string;
  filmSumber: string;
  lisensi: string;
  level: LevelBahasa;
  kategori: string;
  aksen?: string;
  cefr: string;
  durasiDetik: number;
  videoUrl: string;
  youtubeId?: string;
  fokusMateri: string;
  deskripsi: string;
  barisSubtitel: BarisSubtitel[];
}

export interface EntriKamus {
  kata: string;
  artiId: string;
  kelasKata: string;
  contoh: string;
  adaArtiLokal: boolean;
}

export interface DetailKamus {
  kata: string;
  terdaftarDiLeksikon: boolean;
  artiId: string;
  fonetik: string;
  definisi: Array<{
    kelasKata: string;
    makna: string;
    contoh: string;
  }>;
  sinonim: string[];
}

export interface KartuKosakata {
  id: number;
  kata: string;
  artiId: string;
  contoh: string;
  statusHafal: string;
  dibuatPada: string;
}

export interface WacanaToefl {
  id: string;
  judul: string;
  bidang: string;
  teks: string;
}

export interface SoalToefl {
  id: string;
  nomorBagian: number;
  bagian: "listening" | "structure" | "reading";
  subBagian: string;
  naskahAudio?: string;
  idWacana?: string;
  pertanyaan: string;
  pilihan: string[];
  indeksBenar: number;
  penjelasan: string;
}

export interface RiwayatToefl {
  id: number;
  mode: string;
  benarListening: number;
  benarStructure: number;
  benarReading: number;
  totalSoal: number;
  skorSkala: number;
  levelCefr: string;
  durasiDetik: number;
  dibuatPada: string;
}
