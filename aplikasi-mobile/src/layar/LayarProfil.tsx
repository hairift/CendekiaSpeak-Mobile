import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { DAFTAR_KUESIONER_GFORM } from "../konfigurasi/tautanRiset";
import {
  ambilUrlServer,
  perbaruiProfilPengguna,
  putarSuaraSupertonic,
  simpanUrlServer,
} from "../layanan/apiKlien";
import type { ModeTema, PaletWarna } from "../tema/paletWarna";
import type {
  LevelBahasa,
  ProfilPengguna,
  SuaraSupertonic,
} from "../tipe/modelData";

interface PropertiProfil {
  palet: PaletWarna;
  pengguna: ProfilPengguna;
  modeTema: ModeTema;
  ubahTema: (mode: ModeTema) => void;
  saatProfilBerubah: (profilBaru: ProfilPengguna) => void;
  saatKeluar: () => void;
}

const DAFTAR_SUARA: Array<{ id: SuaraSupertonic; label: string }> = [
  { id: "F1", label: "F1 Hangat" },
  { id: "F2", label: "F2 Jernih" },
  { id: "F3", label: "F3 Akademik" },
  { id: "F4", label: "F4 Santai" },
  { id: "F5", label: "F5 Tegas" },
];

export function LayarProfil({
  palet,
  pengguna,
  modeTema,
  ubahTema,
  saatProfilBerubah,
  saatKeluar,
}: PropertiProfil) {
  const [nama, setNama] = useState(pengguna.nama);
  const [programStudi, setProgramStudi] = useState(pengguna.programStudi);
  const [levelBahasa, setLevelBahasa] = useState<LevelBahasa>(pengguna.levelBahasa);
  const [suaraTts, setSuaraTts] = useState<SuaraSupertonic>(pengguna.suaraTts || "F1");
  const [teksServer, setTeksServer] = useState(ambilUrlServer());
  const [pesanStatus, setPesanStatus] = useState<string | null>(null);
  const [sedangSimpan, setSedangSimpan] = useState(false);

  const simpanPerubahan = async () => {
    setSedangSimpan(true);
    setPesanStatus(null);
    try {
      await simpanUrlServer(teksServer);
      const baru = await perbaruiProfilPengguna({
        nama,
        programStudi,
        levelBahasa,
        suaraTts,
      });
      saatProfilBerubah(baru);
      setPesanStatus("Pengaturan profil tersimpan.");
    } catch (galat) {
      setPesanStatus(
        galat instanceof Error ? galat.message : "Gagal menyimpan perubahan."
      );
    } finally {
      setSedangSimpan(false);
    }
  };

  return (
    <ScrollView
      style={[gaya.wadah, { backgroundColor: palet.latar }]}
      contentContainerStyle={gaya.isi}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[gaya.judul, { color: palet.teksUtama }]}>Profil & Pengaturan</Text>
      <Text style={[gaya.subJudul, { color: palet.teksSekunder }]}>
        {pengguna.universitas}
      </Text>

      {/* Identitas Akun */}
      <View
        style={[
          gaya.kartu,
          { backgroundColor: palet.permukaan, borderColor: palet.garis, marginTop: 16 },
        ]}
      >
        <Text style={[gaya.labelBagian, { color: palet.teksUtama }]}>Data Akun</Text>

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>Nama Lengkap</Text>
        <TextInput
          value={nama}
          onChangeText={setNama}
          style={[
            gaya.input,
            { backgroundColor: palet.latar, borderColor: palet.garis, color: palet.teksUtama },
          ]}
        />

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>Program Studi</Text>
        <TextInput
          value={programStudi}
          onChangeText={setProgramStudi}
          style={[
            gaya.input,
            { backgroundColor: palet.latar, borderColor: palet.garis, color: palet.teksUtama },
          ]}
        />

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>Level Belajar</Text>
        <View style={gaya.deretCip}>
          {(["pemula", "menengah", "lanjutan"] as LevelBahasa[]).map((lv) => {
            const aktif = levelBahasa === lv;
            return (
              <Pressable
                key={lv}
                onPress={() => setLevelBahasa(lv)}
                style={[
                  gaya.cip,
                  {
                    borderColor: aktif ? palet.utama : palet.garis,
                    backgroundColor: aktif ? palet.utamaLembut : palet.latar,
                  },
                ]}
              >
                <Text
                  style={{
                    color: aktif ? palet.utama : palet.teksSekunder,
                    fontSize: 13,
                    fontWeight: "600",
                    textTransform: "capitalize",
                  }}
                >
                  {lv}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Tampilan & Suara Supertonic Female TTS */}
      <View
        style={[
          gaya.kartu,
          { backgroundColor: palet.permukaan, borderColor: palet.garis, marginTop: 14 },
        ]}
      >
        <Text style={[gaya.labelBagian, { color: palet.teksUtama }]}>
          Tampilan & Suara TTS
        </Text>

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>Tema Aplikasi</Text>
        <View style={gaya.deretCip}>
          {(
            [
              { nilai: "terang", label: "Mode Terang" },
              { nilai: "gelap", label: "Mode Gelap" },
            ] as Array<{ nilai: ModeTema; label: string }>
          ).map((t) => {
            const aktif = modeTema === t.nilai;
            return (
              <Pressable
                key={t.nilai}
                onPress={() => ubahTema(t.nilai)}
                style={[
                  gaya.cip,
                  {
                    borderColor: aktif ? palet.utama : palet.garis,
                    backgroundColor: aktif ? palet.utamaLembut : palet.latar,
                  },
                ]}
              >
                <Text
                  style={{
                    color: aktif ? palet.utama : palet.teksSekunder,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
          Suara Supertonic Perempuan (Kamus & TOEFL Listening)
        </Text>
        <View style={gaya.deretCip}>
          {DAFTAR_SUARA.map((s) => {
            const aktif = suaraTts === s.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => {
                  setSuaraTts(s.id);
                  putarSuaraSupertonic(
                    "Hello, I am your CendekiaSpeak English voice assistant.",
                    s.id
                  ).catch(() => {});
                }}
                style={[
                  gaya.cip,
                  {
                    borderColor: aktif ? palet.utama : palet.garis,
                    backgroundColor: aktif ? palet.utamaLembut : palet.latar,
                  },
                ]}
              >
                <Text
                  style={{
                    color: aktif ? palet.utama : palet.teksSekunder,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
          Server Sela AI Opsional (kosongkan untuk Mode All-in-One Mandiri)
        </Text>
        <TextInput
          value={teksServer}
          onChangeText={setTeksServer}
          autoCapitalize="none"
          placeholder="Kosong = All-in-One Cloud Langsung"
          placeholderTextColor={palet.teksRedup}
          style={[
            gaya.input,
            { backgroundColor: palet.latar, borderColor: palet.garis, color: palet.teksUtama },
          ]}
        />

        {pesanStatus && (
          <Text style={{ color: palet.sukses, fontSize: 13, fontWeight: "600", marginTop: 10 }}>
            {pesanStatus}
          </Text>
        )}

        <Pressable
          disabled={sedangSimpan}
          onPress={simpanPerubahan}
          style={[gaya.tombolSimpan, { backgroundColor: palet.utama }]}
        >
          <Text style={{ color: palet.utamaTeks, fontWeight: "700", fontSize: 14 }}>
            {sedangSimpan ? "Menyimpan..." : "Simpan Pengaturan"}
          </Text>
        </Pressable>
      </View>

      {/* Instrumen Penelitian Terpisah melalui Google Form */}
      <Text style={[gaya.judulSeksi, { color: palet.teksUtama, marginTop: 22 }]}>
        Kuesioner Penelitian (Google Form)
      </Text>
      <Text style={{ color: palet.teksSekunder, fontSize: 12, marginBottom: 10, lineHeight: 18 }}>
        Seluruh instrumen Pre-Test, Post-Test, pengalaman pengguna (SUS), dan pengujian aplikasi dipisahkan melalui Google Form eksternal.
      </Text>

      <View
        style={[
          gaya.daftarGaris,
          { backgroundColor: palet.permukaan, borderColor: palet.garis },
        ]}
      >
        {DAFTAR_KUESIONER_GFORM.map((item, idx) => (
          <Pressable
            key={item.id}
            accessibilityRole="link"
            onPress={() => Linking.openURL(item.tautanGform)}
            style={[
              gaya.barisForm,
              idx > 0 && { borderTopWidth: 1, borderTopColor: palet.garis },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: palet.utama, fontSize: 11, fontWeight: "700" }}>
                {item.tahap}
              </Text>
              <Text style={{ color: palet.teksUtama, fontSize: 14, fontWeight: "700", marginTop: 2 }}>
                {item.judul}
              </Text>
              <Text style={{ color: palet.teksSekunder, fontSize: 12, marginTop: 2, lineHeight: 17 }}>
                {item.ringkasan}
              </Text>
            </View>
            <Ionicons name="open-outline" size={18} color={palet.utama} />
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={saatKeluar}
        style={[
          gaya.tombolKeluar,
          { borderColor: palet.bahaya, backgroundColor: palet.bahayaLembut },
        ]}
      >
        <Ionicons name="log-out-outline" size={18} color={palet.bahaya} />
        <Text style={{ color: palet.bahaya, fontWeight: "700", fontSize: 14 }}>
          Keluar Akun
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  isi: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 34,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  judul: { fontSize: 22, fontWeight: "700", letterSpacing: -0.3 },
  subJudul: { fontSize: 13, marginTop: 3 },
  kartu: { borderRadius: 16, borderWidth: 1, padding: 16 },
  labelBagian: { fontSize: 15, fontWeight: "700", marginBottom: 4 },
  labelInput: { fontSize: 12, fontWeight: "600", marginTop: 12, marginBottom: 6 },
  input: {
    minHeight: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  deretCip: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  tombolSimpan: {
    marginTop: 16,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  judulSeksi: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  daftarGaris: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  barisForm: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  tombolKeluar: {
    marginTop: 22,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});
