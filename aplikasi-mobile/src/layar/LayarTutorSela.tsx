import React, { useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { ambilUrlServer } from "../layanan/apiKlien";
import type { PaletWarna } from "../tema/paletWarna";

interface PropertiTutorSela {
  palet: PaletWarna;
}

interface PesanPercakapan {
  id: string;
  pengirim: "pengguna" | "sela";
  teks: string;
}

const CONTOH_PERTANYAAN = [
  { label: "Perkenalan Sela", teks: "Hi Sela, please introduce yourself briefly." },
  { label: "Latihan Wawancara", teks: "Can we practice a job interview in English?" },
  { label: "Topik Kampus", teks: "Let's talk about university life in English." },
];

export function LayarTutorSela({ palet }: PropertiTutorSela) {
  const [statusKoneksi, setStatusKoneksi] = useState<
    "terputus" | "menghubungkan" | "terhubung"
  >("terputus");
  const [selaBerbicara, setSelaBerbicara] = useState(false);
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const [inputTeks, setInputTeks] = useState("");
  const [riwayat, setRiwayat] = useState<PesanPercakapan[]>([]);

  const refWebView = useRef<WebView | null>(null);
  const refIframe = useRef<HTMLIFrameElement | null>(null);

  const urlStudio = `${ambilUrlServer()}/studio-3d-sela?tema=${palet.mode}&api=${encodeURIComponent(
    ambilUrlServer()
  )}`;

  const kirimPerintahKeStudio = (muatan: Record<string, unknown>) => {
    const teks = JSON.stringify(muatan);
    if (Platform.OS === "web") {
      try {
        refIframe.current?.contentWindow?.postMessage(teks, "*");
      } catch {}
    } else {
      refWebView.current?.postMessage(teks);
    }
  };

  // Sinkronkan tema terang/gelap ke pencahayaan studio 3D tanpa memuat ulang model
  useEffect(() => {
    kirimPerintahKeStudio({ perintah: "atur_tema", tema: palet.mode });
  }, [palet.mode]);

  const prosesPesanDariStudio = (dataMentah: unknown) => {
    try {
      const pesan = typeof dataMentah === "string" ? JSON.parse(dataMentah) : dataMentah;
      if (!pesan || typeof pesan !== "object") return;
      const obj = pesan as Record<string, unknown>;
      if (obj.tipe === "status_koneksi") {
        const st = obj.status;
        if (st === "terhubung" || st === "menghubungkan" || st === "terputus") {
          setStatusKoneksi(st);
          if (st === "terhubung") setPesanGalat(null);
        }
      } else if (obj.tipe === "status_bicara") {
        setSelaBerbicara(Boolean(obj.sedangBerbicara));
      } else if (obj.tipe === "transkrip_pengguna" && typeof obj.teks === "string") {
        setRiwayat((lama) => [
          ...lama.slice(-24),
          { id: `u-${Date.now()}-${Math.random()}`, pengirim: "pengguna", teks: obj.teks as string },
        ]);
      } else if (obj.tipe === "transkrip_sela" && typeof obj.teks === "string") {
        setRiwayat((lama) => [
          ...lama.slice(-24),
          { id: `s-${Date.now()}-${Math.random()}`, pengirim: "sela", teks: obj.teks as string },
        ]);
      } else if (obj.tipe === "galat" && typeof obj.pesan === "string") {
        setPesanGalat(obj.pesan);
      }
    } catch {
      // Abaikan pesan jendela lain yang bukan dari Studio 3D
    }
  };

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const pendengar = (event: MessageEvent) => prosesPesanDariStudio(event.data);
    window.addEventListener("message", pendengar);
    return () => window.removeEventListener("message", pendengar);
  }, []);

  const ubahKoneksiSuara = () => {
    setPesanGalat(null);
    if (statusKoneksi === "terputus") {
      kirimPerintahKeStudio({
        perintah: "mulai_bicara",
        macAddress: "00:00:00:00:00:dd",
      });
    } else {
      kirimPerintahKeStudio({ perintah: "hentikan_bicara" });
    }
  };

  const kirimPertanyaan = (teksOpsional?: string) => {
    const bersih = (teksOpsional ?? inputTeks).trim();
    if (!bersih) return;
    setPesanGalat(null);
    if (statusKoneksi === "terputus") {
      setPesanGalat("Ketuk Mulai Bicara terlebih dahulu agar koneksi suara Sela aktif.");
      return;
    }
    kirimPerintahKeStudio({ perintah: "kirim_teks", teks: bersih });
    if (!teksOpsional) setInputTeks("");
  };

  const labelStatus = selaBerbicara
    ? "Sela sedang menjawab"
    : statusKoneksi === "terhubung"
    ? "Terhubung, silakan bertanya dalam bahasa Inggris"
    : statusKoneksi === "menghubungkan"
    ? "Menyambungkan mikrofon ke Sela AI..."
    : "Sela siap membantu saat Anda mulai berbicara";

  return (
    <ScrollView
      style={[gaya.wadah, { backgroundColor: palet.latar }]}
      contentContainerStyle={gaya.isi}
      showsVerticalScrollIndicator={false}
    >
      <View style={gaya.kepala}>
        <Text style={[gaya.judul, { color: palet.teksUtama }]}>
          Tutor 3D Sela
        </Text>
        <Text style={[gaya.subJudul, { color: palet.teksSekunder }]}>
          {labelStatus}
        </Text>
      </View>

      {/* Panggung 3D Sela: tenang saat diam, bergerak & lip-sync realtime saat menjawab, tanpa tombol jeda */}
      <View
        style={[
          gaya.panggung3d,
          {
            borderColor: palet.garis,
            backgroundColor: palet.mode === "gelap" ? "#18202C" : "#E3E8F0",
          },
        ]}
      >
        {Platform.OS === "web" ? (
          React.createElement("iframe", {
            ref: refIframe,
            src: urlStudio,
            title: "Avatar 3D Tutor Sela AI",
            allow: "microphone; autoplay",
            style: { width: "100%", height: "100%", border: "none", display: "block" },
          })
        ) : (
          <WebView
            ref={refWebView}
            source={{ uri: urlStudio }}
            style={{ flex: 1, backgroundColor: "transparent" }}
            javaScriptEnabled
            domStorageEnabled
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            onMessage={(e) => prosesPesanDariStudio(e.nativeEvent.data)}
          />
        )}
      </View>

      {pesanGalat && (
        <View style={[gaya.kotakGalat, { backgroundColor: palet.bahayaLembut }]}>
          <Ionicons name="alert-circle-outline" size={17} color={palet.bahaya} />
          <Text style={[gaya.teksGalat, { color: palet.bahaya }]}>
            {pesanGalat}
          </Text>
        </View>
      )}

      {/* Satu tombol kontrol suara utama yang sederhana dan tegas */}
      <Pressable
        accessibilityRole="button"
        onPress={ubahKoneksiSuara}
        style={[
          gaya.tombolSuaraUtama,
          {
            backgroundColor:
              statusKoneksi === "terputus" ? palet.utama : palet.bahaya,
          },
        ]}
      >
        <Ionicons
          name={statusKoneksi === "terputus" ? "mic-outline" : "stop-circle-outline"}
          size={20}
          color={statusKoneksi === "terputus" ? palet.utamaTeks : "#FFFFFF"}
        />
        <Text
          style={[
            gaya.teksTombolUtama,
            { color: statusKoneksi === "terputus" ? palet.utamaTeks : "#FFFFFF" },
          ]}
        >
          {statusKoneksi === "terputus"
            ? "Mulai Bicara"
            : statusKoneksi === "menghubungkan"
            ? "Menyambungkan..."
            : "Akhiri Sesi Suara"}
        </Text>
      </Pressable>

      {/* Pemicu topik cepat agar mahasiswa pemula tidak bingung memulai */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={gaya.deretContoh}
      >
        {CONTOH_PERTANYAAN.map((item) => (
          <Pressable
            key={item.label}
            onPress={() => kirimPertanyaan(item.teks)}
            style={[
              gaya.cipContoh,
              { backgroundColor: palet.permukaan, borderColor: palet.garis },
            ]}
          >
            <Text style={{ color: palet.teksUtama, fontSize: 12, fontWeight: "600" }}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Kirim pertanyaan teks opsional saat sesi aktif */}
      <View
        style={[
          gaya.barisKirimTeks,
          { backgroundColor: palet.permukaan, borderColor: palet.garis },
        ]}
      >
        <TextInput
          value={inputTeks}
          onChangeText={setInputTeks}
          placeholder="Atau ketik pertanyaan bahasa Inggris..."
          placeholderTextColor={palet.teksRedup}
          onSubmitEditing={() => kirimPertanyaan()}
          style={[gaya.inputPesan, { color: palet.teksUtama }]}
        />
        <Pressable
          accessibilityLabel="Kirim pesan ke Sela"
          onPress={() => kirimPertanyaan()}
          style={[gaya.tombolKirim, { backgroundColor: palet.utama }]}
        >
          <Ionicons name="send" size={16} color={palet.utamaTeks} />
        </Pressable>
      </View>

      {/* Transkrip ringkas percakapan */}
      {riwayat.length > 0 && (
        <View style={gaya.daftarTranskrip}>
          {riwayat.map((item) => {
            const dariPengguna = item.pengirim === "pengguna";
            return (
              <View
                key={item.id}
                style={[
                  gaya.gelembung,
                  {
                    alignSelf: dariPengguna ? "flex-end" : "flex-start",
                    backgroundColor: dariPengguna
                      ? palet.utama
                      : palet.permukaan,
                    borderColor: dariPengguna ? palet.utama : palet.garis,
                  },
                ]}
              >
                <Text
                  style={{
                    color: dariPengguna ? palet.utamaTeks : palet.teksUtama,
                    fontSize: 14,
                    lineHeight: 20,
                  }}
                >
                  {item.teks}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  wadah: { flex: 1 },
  isi: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  kepala: { marginBottom: 12 },
  judul: { fontSize: 22, fontWeight: "700", letterSpacing: -0.3 },
  subJudul: { fontSize: 13, marginTop: 3 },
  panggung3d: {
    height: 360,
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 14,
  },
  kotakGalat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 11,
    marginBottom: 12,
  },
  teksGalat: { flex: 1, fontSize: 13, fontWeight: "500" },
  tombolSuaraUtama: {
    minHeight: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12,
  },
  teksTombolUtama: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  deretContoh: {
    gap: 8,
    paddingBottom: 12,
  },
  cipContoh: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  barisKirimTeks: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    minHeight: 48,
    gap: 8,
  },
  inputPesan: { flex: 1, fontSize: 14 },
  tombolKirim: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  daftarTranskrip: {
    marginTop: 16,
    gap: 8,
  },
  gelembung: {
    maxWidth: "85%",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
});
