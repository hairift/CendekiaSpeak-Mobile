// Sistem warna Warm Academic Tactile untuk CendekiaSpeak Mobile (kontras WCAG AA)

export type ModeTema = "terang" | "gelap";

export interface PaletWarna {
  mode: ModeTema;
  latar: string;
  permukaan: string;
  permukaanHalus: string;
  garis: string;
  teksUtama: string;
  teksSekunder: string;
  teksRedup: string;
  utama: string;
  utamaTeks: string;
  utamaLembut: string;
  sukses: string;
  suksesLembut: string;
  bahaya: string;
  bahayaLembut: string;
  peringatan: string;
  peringatanLembut: string;
  latarTab: string;
}

export const PALET_TERANG: PaletWarna = {
  mode: "terang",
  latar: "#F8F7F4",
  permukaan: "#FFFFFF",
  permukaanHalus: "#EFECE6",
  garis: "#E3DFD7",
  teksUtama: "#181A1F",
  teksSekunder: "#525866",
  teksRedup: "#737A8A",
  utama: "#1446A0",
  utamaTeks: "#FFFFFF",
  utamaLembut: "#E8EFFB",
  sukses: "#166534",
  suksesLembut: "#E6F4EC",
  bahaya: "#B42318",
  bahayaLembut: "#FCEBE9",
  peringatan: "#9A5B00",
  peringatanLembut: "#FEF3DC",
  latarTab: "#FFFFFF",
};

export const PALET_GELAP: PaletWarna = {
  mode: "gelap",
  latar: "#101318",
  permukaan: "#181D25",
  permukaanHalus: "#212834",
  garis: "#2A3342",
  teksUtama: "#EEF1F6",
  teksSekunder: "#A6B0BF",
  teksRedup: "#7F8A9C",
  utama: "#6EA8FE",
  utamaTeks: "#0D1524",
  utamaLembut: "#1D2C44",
  sukses: "#4ADE80",
  suksesLembut: "#143022",
  bahaya: "#F87171",
  bahayaLembut: "#3A1B1E",
  peringatan: "#FBBF24",
  peringatanLembut: "#352811",
  latarTab: "#151A22",
};

export function ambilPalet(mode: ModeTema): PaletWarna {
  return mode === "gelap" ? PALET_GELAP : PALET_TERANG;
}
