import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  ambilUrlServer,
  daftarAkunBaru,
  masukAkun,
  simpanUrlServer,
} from "../layanan/apiKlien";
import type { PaletWarna } from "../tema/paletWarna";
import type { LevelBahasa, ProfilPengguna } from "../tipe/modelData";

interface PropertiAutentikasi {
  palet: PaletWarna;
  saatBerhasilMasuk: (pengguna: ProfilPengguna) => void;
}

const PILIHAN_PRODI = [
  "Manajemen",
  "Akuntansi",
  "Teknik Informatika",
  "Sistem Informasi",
  "Desain Komunikasi Visual",
  "Ilmu Komunikasi",
];

const PILIHAN_LEVEL: Array<{ nilai: LevelBahasa; label: string }> = [
  { nilai: "pemula", label: "Pemula (A1-A2)" },
  { nilai: "menengah", label: "Menengah (B1)" },
  { nilai: "lanjutan", label: "Lanjutan (B2-C1)" },
];

export function LayarAutentikasi({
  palet,
  saatBerhasilMasuk,
}: PropertiAutentikasi) {
  const [modeDaftar, setModeDaftar] = useState(false);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [programStudi, setProgramStudi] = useState("Manajemen");
  const [levelBahasa, setLevelBahasa] = useState<LevelBahasa>("menengah");
  const [sedangProses, setSedangProses] = useState(false);
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const [bukaAturServer, setBukaAturServer] = useState(false);
  const [teksServer, setTeksServer] = useState(ambilUrlServer());
  const [infoServer, setInfoServer] = useState<string | null>(null);

  const kirimFormulir = async () => {
    setPesanGalat(null);
    setSedangProses(true);
    try {
      if (modeDaftar) {
        const hasil = await daftarAkunBaru({
          nama,
          email,
          kataSandi,
          programStudi,
          levelBahasa,
        });
        saatBerhasilMasuk(hasil.pengguna);
      } else {
        const hasil = await masukAkun({ email, kataSandi });
        saatBerhasilMasuk(hasil.pengguna);
      }
    } catch (galat) {
      setPesanGalat(
        galat instanceof Error ? galat.message : "Tidak dapat terhubung ke server Sela AI."
      );
    } finally {
      setSedangProses(false);
    }
  };

  const terapkanServer = async () => {
    const tersimpan = await simpanUrlServer(teksServer);
    setTeksServer(tersimpan);
    setInfoServer(`Server aktif: ${tersimpan}`);
  };

  return (
    <KeyboardAvoidingView
      style={[gaya.wadah, { backgroundColor: palet.latar }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={gaya.isiGulir}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={gaya.kepalaMerek}>
          <View style={[gaya.ikonMerek, { backgroundColor: palet.utama }]}>
            <Ionicons name="book-outline" size={26} color={palet.utamaTeks} />
          </View>
          <Text style={[gaya.judulMerek, { color: palet.teksUtama }]}>
            CendekiaSpeak
          </Text>
          <Text style={[gaya.subMerek, { color: palet.teksSekunder }]}>
            Universitas Catur Insan Cendekia
          </Text>
        </View>

        <View
          style={[
            gaya.kartuForm,
            { backgroundColor: palet.permukaan, borderColor: palet.garis },
          ]}
        >
          <View style={[gaya.sakelarMode, { backgroundColor: palet.permukaanHalus }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setModeDaftar(false);
                setPesanGalat(null);
              }}
              style={[
                gaya.tombolSakelar,
                !modeDaftar && { backgroundColor: palet.permukaan },
              ]}
            >
              <Text
                style={[
                  gaya.teksSakelar,
                  { color: !modeDaftar ? palet.teksUtama : palet.teksSekunder },
                ]}
              >
                Masuk
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setModeDaftar(true);
                setPesanGalat(null);
              }}
              style={[
                gaya.tombolSakelar,
                modeDaftar && { backgroundColor: palet.permukaan },
              ]}
            >
              <Text
                style={[
                  gaya.teksSakelar,
                  { color: modeDaftar ? palet.teksUtama : palet.teksSekunder },
                ]}
              >
                Daftar Akun
              </Text>
            </Pressable>
          </View>

          {modeDaftar && (
            <View style={gaya.kelompokInput}>
              <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
                Nama Lengkap
              </Text>
              <TextInput
                value={nama}
                onChangeText={setNama}
                placeholder="Contoh: Nadia Putri"
                placeholderTextColor={palet.teksRedup}
                style={[
                  gaya.kotakInput,
                  {
                    backgroundColor: palet.latar,
                    borderColor: palet.garis,
                    color: palet.teksUtama,
                  },
                ]}
              />
            </View>
          )}

          <View style={gaya.kelompokInput}>
            <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="nama@ucic.ac.id"
              placeholderTextColor={palet.teksRedup}
              style={[
                gaya.kotakInput,
                {
                  backgroundColor: palet.latar,
                  borderColor: palet.garis,
                  color: palet.teksUtama,
                },
              ]}
            />
          </View>

          <View style={gaya.kelompokInput}>
            <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
              Kata Sandi
            </Text>
            <TextInput
              value={kataSandi}
              onChangeText={setKataSandi}
              secureTextEntry
              placeholder="Minimal 6 karakter"
              placeholderTextColor={palet.teksRedup}
              style={[
                gaya.kotakInput,
                {
                  backgroundColor: palet.latar,
                  borderColor: palet.garis,
                  color: palet.teksUtama,
                },
              ]}
            />
          </View>

          {modeDaftar && (
            <>
              <View style={gaya.kelompokInput}>
                <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
                  Program Studi
                </Text>
                <View style={gaya.deretPilihan}>
                  {PILIHAN_PRODI.map((prodi) => {
                    const terpilih = programStudi === prodi;
                    return (
                      <Pressable
                        key={prodi}
                        onPress={() => setProgramStudi(prodi)}
                        style={[
                          gaya.cipPilihan,
                          {
                            borderColor: terpilih ? palet.utama : palet.garis,
                            backgroundColor: terpilih
                              ? palet.utamaLembut
                              : palet.latar,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            gaya.teksCip,
                            { color: terpilih ? palet.utama : palet.teksSekunder },
                          ]}
                        >
                          {prodi}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={gaya.kelompokInput}>
                <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
                  Level Awal
                </Text>
                <View style={gaya.deretPilihan}>
                  {PILIHAN_LEVEL.map((item) => {
                    const terpilih = levelBahasa === item.nilai;
                    return (
                      <Pressable
                        key={item.nilai}
                        onPress={() => setLevelBahasa(item.nilai)}
                        style={[
                          gaya.cipPilihan,
                          {
                            borderColor: terpilih ? palet.utama : palet.garis,
                            backgroundColor: terpilih
                              ? palet.utamaLembut
                              : palet.latar,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            gaya.teksCip,
                            { color: terpilih ? palet.utama : palet.teksSekunder },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          )}

          {pesanGalat && (
            <View style={[gaya.kotakGalat, { backgroundColor: palet.bahayaLembut }]}>
              <Ionicons name="alert-circle-outline" size={18} color={palet.bahaya} />
              <Text style={[gaya.teksGalat, { color: palet.bahaya }]}>
                {pesanGalat}
              </Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={sedangProses}
            onPress={kirimFormulir}
            style={[
              gaya.tombolUtama,
              { backgroundColor: palet.utama, opacity: sedangProses ? 0.7 : 1 },
            ]}
          >
            {sedangProses ? (
              <ActivityIndicator color={palet.utamaTeks} />
            ) : (
              <Text style={[gaya.teksTombolUtama, { color: palet.utamaTeks }]}>
                {modeDaftar ? "Buat Akun" : "Masuk"}
              </Text>
            )}
          </Pressable>
        </View>

        <Pressable
          onPress={() => setBukaAturServer(!bukaAturServer)}
          style={gaya.tombolServerHalus}
        >
          <Ionicons name="server-outline" size={16} color={palet.teksRedup} />
          <Text style={[gaya.teksServerHalus, { color: palet.teksRedup }]}>
            {bukaAturServer ? "Tutup Pengaturan Server" : "Atur Alamat Server Lokal"}
          </Text>
        </Pressable>

        {bukaAturServer && (
          <View
            style={[
              gaya.kartuServer,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            <Text style={[gaya.labelInput, { color: palet.teksSekunder }]}>
              Alamat Backend Sela AI (isi IP Wi-Fi laptop jika dibuka di HP)
            </Text>
            <TextInput
              value={teksServer}
              onChangeText={setTeksServer}
              autoCapitalize="none"
              placeholder="http://192.168.1.10:51000"
              placeholderTextColor={palet.teksRedup}
              style={[
                gaya.kotakInput,
                {
                  backgroundColor: palet.latar,
                  borderColor: palet.garis,
                  color: palet.teksUtama,
                },
              ]}
            />
            <Pressable
              onPress={terapkanServer}
              style={[gaya.tombolSimpanServer, { borderColor: palet.utama }]}
            >
              <Text style={{ color: palet.utama, fontWeight: "600", fontSize: 13 }}>
                Simpan Alamat Server
              </Text>
            </Pressable>
            {infoServer && (
              <Text style={{ color: palet.sukses, fontSize: 12, marginTop: 6 }}>
                {infoServer}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  isiGulir: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  kepalaMerek: {
    alignItems: "center",
    marginBottom: 24,
  },
  ikonMerek: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  judulMerek: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subMerek: {
    fontSize: 14,
    marginTop: 4,
  },
  kartuForm: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
  },
  sakelarMode: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  tombolSakelar: {
    flex: 1,
    minHeight: 42,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  teksSakelar: {
    fontSize: 14,
    fontWeight: "600",
  },
  kelompokInput: {
    marginBottom: 14,
  },
  labelInput: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  kotakInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  deretPilihan: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  cipPilihan: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  teksCip: {
    fontSize: 13,
    fontWeight: "500",
  },
  kotakGalat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  teksGalat: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  tombolUtama: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  teksTombolUtama: {
    fontSize: 15,
    fontWeight: "700",
  },
  tombolServerHalus: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 18,
    paddingVertical: 10,
  },
  teksServerHalus: {
    fontSize: 13,
    fontWeight: "500",
  },
  kartuServer: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 6,
  },
  tombolSimpanServer: {
    marginTop: 10,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
