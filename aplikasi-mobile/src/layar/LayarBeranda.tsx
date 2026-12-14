import React from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { PaletWarna } from "../tema/paletWarna";
import type { ProfilPengguna } from "../tipe/modelData";

export type NamaTabUtama = "beranda" | "belajar" | "sela" | "toefl" | "profil";
export type SubTabBelajar = "materi" | "video" | "kamus";

interface PropertiBeranda {
  palet: PaletWarna;
  pengguna: ProfilPengguna;
  totalVideo: number;
  totalLeksikon: number;
  pindahTab: (tab: NamaTabUtama, subBelajar?: SubTabBelajar) => void;
}

export function LayarBeranda({
  palet,
  pengguna,
  totalVideo,
  totalLeksikon,
  pindahTab,
}: PropertiBeranda) {
  const namaDepan = pengguna.nama.trim().split(" ")[0] || "Mahasiswa";
  const stat = pengguna.statistik;
  const rasioHarian = Math.min(
    1,
    pengguna.targetMenit > 0 ? stat.menitHariIni / pengguna.targetMenit : 0
  );

  const labelLevel =
    pengguna.levelBahasa === "pemula"
      ? "Pemula"
      : pengguna.levelBahasa === "lanjutan"
      ? "Lanjutan"
      : "Menengah";

  const pintasanUtama: Array<{
    id: string;
    judul: string;
    keterangan: string;
    ikon: keyof typeof Ionicons.glyphMap;
    aksi: () => void;
  }> = [
    {
      id: "materi",
      judul: "Kurikulum Kampus",
      keterangan: `${stat.unitSelesai} dari ${stat.totalUnit} unit selesai`,
      ikon: "book-outline",
      aksi: () => pindahTab("belajar", "materi"),
    },
    {
      id: "video",
      judul: "Video Belajar",
      keterangan: `${totalVideo} video terverifikasi`,
      ikon: "play-circle-outline",
      aksi: () => pindahTab("belajar", "video"),
    },
    {
      id: "sela",
      judul: "Tutor 3D Sela",
      keterangan: "Latihan bicara suara realtime",
      ikon: "mic-outline",
      aksi: () => pindahTab("sela"),
    },
    {
      id: "toefl",
      judul: "Simulasi TOEFL ITP",
      keterangan: "140 soal standar 310-677",
      ikon: "school-outline",
      aksi: () => pindahTab("toefl"),
    },
  ];

  return (
    <ScrollView
      style={[gaya.wadah, { backgroundColor: palet.latar }]}
      contentContainerStyle={gaya.isi}
      showsVerticalScrollIndicator={false}
    >
      <View style={gaya.kepala}>
        <View style={{ flex: 1 }}>
          <Text style={[gaya.salam, { color: palet.teksUtama }]}>
            Halo, {namaDepan}
          </Text>
          <Text style={[gaya.subSalam, { color: palet.teksSekunder }]}>
            {pengguna.programStudi} ({labelLevel})
          </Text>
        </View>
        <View style={[gaya.lencanaStreak, { backgroundColor: palet.utamaLembut }]}>
          <Ionicons name="flame-outline" size={16} color={palet.utama} />
          <Text style={[gaya.teksStreak, { color: palet.utama }]}>
            {stat.beruntunHari} hari
          </Text>
        </View>
      </View>

      <View
        style={[
          gaya.kartuRingkas,
          { backgroundColor: palet.permukaan, borderColor: palet.garis },
        ]}
      >
        <View style={gaya.barisJudulProgres}>
          <Text style={[gaya.judulBagianKecil, { color: palet.teksUtama }]}>
            Target Harian
          </Text>
          <Text style={[gaya.nilaiProgres, { color: palet.utama }]}>
            {stat.menitHariIni} / {pengguna.targetMenit} menit
          </Text>
        </View>
        <View style={[gaya.relProgres, { backgroundColor: palet.permukaanHalus }]}>
          <View
            style={[
              gaya.isiProgres,
              {
                backgroundColor: palet.utama,
                width: `${Math.max(6, Math.round(rasioHarian * 100))}%`,
              },
            ]}
          />
        </View>

        <View style={[gaya.barisAngka, { borderTopColor: palet.garis }]}>
          <View style={gaya.kolomAngka}>
            <Text style={[gaya.angkaBesar, { color: palet.teksUtama }]}>
              {stat.unitSelesai}/{stat.totalUnit}
            </Text>
            <Text style={[gaya.labelAngka, { color: palet.teksSekunder }]}>
              Unit Materi
            </Text>
          </View>
          <View style={[gaya.pemisahVertikal, { backgroundColor: palet.garis }]} />
          <View style={gaya.kolomAngka}>
            <Text style={[gaya.angkaBesar, { color: palet.teksUtama }]}>
              {stat.skorToeflTertinggi > 0 ? stat.skorToeflTertinggi : "-"}
            </Text>
            <Text style={[gaya.labelAngka, { color: palet.teksSekunder }]}>
              Skor TOEFL
            </Text>
          </View>
          <View style={[gaya.pemisahVertikal, { backgroundColor: palet.garis }]} />
          <View style={gaya.kolomAngka}>
            <Text style={[gaya.angkaBesar, { color: palet.teksUtama }]}>
              {stat.kartuKosakata}
            </Text>
            <Text style={[gaya.labelAngka, { color: palet.teksSekunder }]}>
              Kartu Kata
            </Text>
          </View>
        </View>
      </View>

      <Text style={[gaya.judulSeksi, { color: palet.teksUtama }]}>
        Menu Belajar
      </Text>

      <View style={gaya.kisiMenu}>
        {pintasanUtama.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={item.aksi}
            style={({ pressed }) => [
              gaya.ubinMenu,
              {
                backgroundColor: palet.permukaan,
                borderColor: palet.garis,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={[gaya.ikonUbin, { backgroundColor: palet.utamaLembut }]}>
              <Ionicons name={item.ikon} size={22} color={palet.utama} />
            </View>
            <Text style={[gaya.judulUbin, { color: palet.teksUtama }]}>
              {item.judul}
            </Text>
            <Text style={[gaya.ketUbin, { color: palet.teksSekunder }]}>
              {item.keterangan}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => pindahTab("belajar", "kamus")}
        style={({ pressed }) => [
          gaya.barisKamus,
          {
            backgroundColor: palet.permukaan,
            borderColor: palet.garis,
            opacity: pressed ? 0.86 : 1,
          },
        ]}
      >
        <View style={[gaya.ikonUbin, { backgroundColor: palet.permukaanHalus }]}>
          <Ionicons name="search-outline" size={20} color={palet.teksUtama} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[gaya.judulUbin, { color: palet.teksUtama }]}>
            Kamus Leksikon Inggris
          </Text>
          <Text style={[gaya.ketUbin, { color: palet.teksSekunder }]}>
            Jelajahi {totalLeksikon.toLocaleString("id-ID")} kata dengan suara pelafalan
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={palet.teksRedup} />
      </Pressable>
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  isi: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  kepala: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
    gap: 12,
  },
  salam: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  subSalam: {
    fontSize: 14,
    marginTop: 2,
  },
  lencanaStreak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  teksStreak: {
    fontSize: 13,
    fontWeight: "700",
  },
  kartuRingkas: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 22,
  },
  barisJudulProgres: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  judulBagianKecil: {
    fontSize: 15,
    fontWeight: "700",
  },
  nilaiProgres: {
    fontSize: 13,
    fontWeight: "700",
  },
  relProgres: {
    height: 7,
    borderRadius: 99,
    overflow: "hidden",
    marginBottom: 18,
  },
  isiProgres: {
    height: "100%",
    borderRadius: 99,
  },
  barisAngka: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    paddingTop: 14,
  },
  kolomAngka: {
    flex: 1,
    alignItems: "center",
  },
  pemisahVertikal: {
    width: 1,
    height: 30,
  },
  angkaBesar: {
    fontSize: 18,
    fontWeight: "700",
  },
  labelAngka: {
    fontSize: 12,
    marginTop: 3,
  },
  judulSeksi: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  kisiMenu: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 14,
  },
  ubinMenu: {
    width: "48%",
    flexGrow: 1,
    minWidth: 156,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  ikonUbin: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  judulUbin: {
    fontSize: 15,
    fontWeight: "700",
  },
  ketUbin: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  barisKamus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
});
