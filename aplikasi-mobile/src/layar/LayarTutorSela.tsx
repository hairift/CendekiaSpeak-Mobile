import React, { useEffect, useMemo, useRef, useState } from "react";
import { LocalIcon, type IconName } from "../Icon";
import {
  AppState,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import script from "../data/studio.json";
const CDN_MEDIA_PUBLIK =
  "https://cdn.jsdelivr.net/gh/hairift/CendekiaSpeak-Mobile@main/aset-media";
import { KlienSelaCloudLangsung } from "../layanan/selaCloudAi";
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
  { label: "Sapa Sela", teks: "Hi Sela!" },
  { label: "Latihan Bicara", teks: "Practice English!" },
  { label: "Wawancara Kerja", teks: "Job interview?" },
  { label: "Topik Kampus", teks: "Campus life?" },
];

// HTML panggung 3D mandiri untuk Android APK (berjalan tanpa laptop lewat CDN publik gratis)
function buatHtmlStudioMandiri(
  tema: "terang" | "gelap",
  urlServerOpsional: string,
): string {
  const latar = tema === "gelap" ? "#1E2736" : "#E8EDF4";
  const warnaTeks = tema === "gelap" ? "#EEF1F6" : "#181A1F";
  const urlModel = urlServerOpsional
    ? `${urlServerOpsional}/media/model/ai-sela.glb`
    : `${CDN_MEDIA_PUBLIK}/model/ai-sela.glb`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background-color: ${latar}; font-family: sans-serif; }
    #wadah-kanvas { position: relative; width: 100%; height: 100%; touch-action: none; }
    #lapis-memuat { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: ${latar}; color: ${warnaTeks}; font-size: 13px; font-weight: 600; z-index: 10; padding: 16px; text-align: center; }
    .lingkar-muat { width: 30px; height: 30px; border: 3px solid rgba(20,70,160,0.25); border-top-color: #1446A0; border-radius: 50%; animation: putar 0.85s linear infinite; }
    @keyframes putar { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div id="wadah-kanvas">
    <div id="lapis-memuat">
      <div class="lingkar-muat"></div>
      <span id="teks-memuat">Menyiapkan Avatar 3D Sela...</span>
    </div>
  </div>
  <audio id="audio-sela" autoplay playsinline style="display:none;"></audio>
  <script>
    window.studioParams="?tema=${tema}&model=${encodeURIComponent(urlModel)}";
  </script>
  <script type="module">${script.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>`;
}

export function LayarTutorSela({ palet }: PropertiTutorSela) {
  const [statusKoneksi, setStatusKoneksi] = useState<
    "terputus" | "menghubungkan" | "terhubung"
  >("terputus");
  const [selaBerbicara, setSelaBerbicara] = useState(false);
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const [inputTeks, setInputTeks] = useState("");
  const [riwayat, setRiwayat] = useState<PesanPercakapan[]>([]);

  const webEcho = useRef({ text: "", time: 0 });
  const refWebView = useRef<WebView | null>(null);
  const refIframe = useRef<HTMLIFrameElement | null>(null);
  const refCloud = useRef<KlienSelaCloudLangsung | null>(null);

  const urlServer = "";
  const pakaiModeCloudNative = Platform.OS !== "web";
  // HTML stabil agar pergantian tema tidak mereload model 3D (tema dikirim lewat postMessage)
  const temaAwalRef = useRef(palet.mode);
  const htmlMandiri = useMemo(
    () => buatHtmlStudioMandiri(temaAwalRef.current, urlServer),
    [urlServer],
  );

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

  useEffect(() => {
    kirimPerintahKeStudio({ perintah: "atur_tema", tema: palet.mode });
  }, [palet.mode]);

  useEffect(() => {
    const disconnect = () => {
      kirimPerintahKeStudio({ perintah: "hentikan_mik_cloud" });
      refCloud.current?.putuskan();
      refCloud.current = null;
    };
    const handler = AppState.addEventListener("change", (state) => {
      if (state === "background") disconnect();
    });
    return () => {
      handler.remove();
      disconnect();
    };
  }, []);

  const prosesPesanDariStudio = (dataMentah: unknown) => {
    try {
      const pesan =
        typeof dataMentah === "string" ? JSON.parse(dataMentah) : dataMentah;
      if (!pesan || typeof pesan !== "object") return;
      const obj = pesan as Record<string, unknown>;

      if (obj.tipe === "info_mik_cloud" && obj.tersedia === false) {
        setPesanGalat(
          "Perbarui Android System WebView untuk menggunakan suara. Kamu masih bisa mengirim pesan singkat.",
        );
      } else if (obj.tipe === "opus_mik" && typeof obj.data === "string") {
        refCloud.current?.kirimOpusMikrofon(obj.data);
      } else if (obj.tipe === "status_koneksi") {
        const st = obj.status;
        if (st === "terhubung" || st === "menghubungkan" || st === "terputus") {
          setStatusKoneksi(st);
          if (st === "terhubung") setPesanGalat(null);
        }
      } else if (obj.tipe === "status_bicara") {
        setSelaBerbicara(Boolean(obj.sedangBerbicara));
      } else if (
        obj.tipe === "transkrip_pengguna" &&
        typeof obj.teks === "string"
      ) {
        const text = obj.teks.toLowerCase().replace(/[\s.!?,]/g, "");
        if (
          text === webEcho.current.text &&
          Date.now() - webEcho.current.time < 4000
        )
          return;
        webEcho.current = { text, time: Date.now() };
        setRiwayat((lama) => [
          ...lama.slice(-24),
          {
            id: `u-${Date.now()}-${Math.random()}`,
            pengirim: "pengguna",
            teks: obj.teks as string,
          },
        ]);
      } else if (
        obj.tipe === "transkrip_sela" &&
        typeof obj.teks === "string"
      ) {
        setRiwayat((lama) => [
          ...lama.slice(-24),
          {
            id: `s-${Date.now()}-${Math.random()}`,
            pengirim: "sela",
            teks: obj.teks as string,
          },
        ]);
      } else if (obj.tipe === "galat" && typeof obj.pesan === "string") {
        setPesanGalat(obj.pesan);
      }
    } catch {}
  };

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const pendengar = (event: MessageEvent) => {
      if (event.source === refIframe.current?.contentWindow)
        prosesPesanDariStudio(event.data);
    };
    window.addEventListener("message", pendengar);
    return () => window.removeEventListener("message", pendengar);
  }, []);

  const mintaIzinMikrofonAndroid = async (): Promise<boolean> => {
    if (Platform.OS !== "android") return true;
    try {
      const hasil = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: "Izin Mikrofon Tutor 3D Sela",
          message:
            "CendekiaSpeak memerlukan mikrofon agar Anda dapat berbicara langsung dengan Sela AI.",
          buttonPositive: "Izinkan",
          buttonNegative: "Batal",
        },
      );
      return hasil === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  };

  const ubahKoneksiSuara = async () => {
    setPesanGalat(null);

    if (pakaiModeCloudNative) {
      if (statusKoneksi === "terputus") {
        const diizinkan = await mintaIzinMikrofonAndroid();
        if (!diizinkan) {
          setPesanGalat(
            "Izin mikrofon diperlukan untuk berbicara langsung dengan Sela AI.",
          );
          return;
        }
        const klien = new KlienSelaCloudLangsung({
          saatStatus: (st) => {
            if (st === "terputus")
              kirimPerintahKeStudio({ perintah: "hentikan_mik_cloud" });
            setStatusKoneksi(st);
          },
          saatBicara: (aktif) => {
            setSelaBerbicara(aktif);
            kirimPerintahKeStudio({ perintah: "set_bicara", aktif });
          },
          saatTranskripPengguna: (teks) =>
            setRiwayat((lama) => [
              ...lama.slice(-24),
              {
                id: `u-${Date.now()}-${Math.random()}`,
                pengirim: "pengguna",
                teks,
              },
            ]),
          saatTranskripSela: (teks) =>
            setRiwayat((lama) => [
              ...lama.slice(-24),
              {
                id: `s-${Date.now()}-${Math.random()}`,
                pengirim: "sela",
                teks,
              },
            ]),
          saatOpusMasuk: (data, sampleRate) =>
            kirimPerintahKeStudio({
              perintah: "putar_opus_cloud",
              data,
              sampleRate,
            }),
          saatGalat: (pesan) => setPesanGalat(pesan),
        });
        refCloud.current = klien;
        const ok = await klien.hubungkan();
        if (ok && refCloud.current === klien) {
          kirimPerintahKeStudio({ perintah: "mulai_mik_cloud" });
        }
      } else {
        kirimPerintahKeStudio({ perintah: "hentikan_mik_cloud" });
        refCloud.current?.putuskan();
        refCloud.current = null;
      }
      return;
    }

    // Mode WebRTC via server Sela AI (jika pengguna menghubungkan server lokal/cloud)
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
    if (pakaiModeCloudNative) {
      if (refCloud.current && statusKoneksi === "terhubung") {
        refCloud.current.kirimPemicuTeks(bersih);
        if (!teksOpsional) setInputTeks("");
      } else {
        setPesanGalat(
          "Ketuk Mulai Bicara terlebih dahulu agar koneksi Sela AI Cloud aktif.",
        );
      }
      return;
    }

    if (statusKoneksi === "terputus") {
      setPesanGalat(
        "Ketuk Mulai Bicara terlebih dahulu agar koneksi suara Sela aktif.",
      );
      return;
    }
    kirimPerintahKeStudio({ perintah: "kirim_teks", teks: bersih });
    if (!teksOpsional) setInputTeks("");
  };

  const labelStatus = selaBerbicara
    ? "Sela sedang menjawab"
    : statusKoneksi === "terhubung"
      ? "Terhubung ke Sela AI, silakan bicara dalam bahasa Inggris"
      : statusKoneksi === "menghubungkan"
        ? "Menyambungkan ke Sela AI Cloud..."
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
          {Platform.OS === "web"
            ? "Percakapan suara tersedia di Android"
            : labelStatus}
        </Text>
      </View>

      {/* Panggung 3D Sela: pencahayaan hangat cerah alami, tenang saat diam, realtime saat menjawab */}
      <View
        style={[
          gaya.panggung3d,
          {
            borderColor: palet.garis,
            backgroundColor: palet.mode === "gelap" ? "#1E2736" : "#E8EDF4",
          },
        ]}
      >
        {Platform.OS === "web" ? (
          React.createElement("iframe", {
            ref: refIframe,
            srcDoc: htmlMandiri,
            title: "Avatar 3D Tutor Sela AI",
            allow: "microphone; autoplay",
            style: {
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            },
          })
        ) : (
          <WebView
            ref={refWebView}
            source={{ html: htmlMandiri, baseUrl: "https://localhost" }}
            scrollEnabled={false}
            originWhitelist={["https://localhost*"]}
            style={{ flex: 1, backgroundColor: "transparent" }}
            javaScriptEnabled
            domStorageEnabled
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            onMessage={(e) => prosesPesanDariStudio(e.nativeEvent.data)}
          />
        )}
      </View>

      <Text style={{ color: palet.teksSekunder }}>
        Saat dimulai, suara dan pesan diproses layanan AI eksternal. Hindari
        data pribadi.
      </Text>
      {pesanGalat && (
        <View
          style={[gaya.kotakGalat, { backgroundColor: palet.bahayaLembut }]}
        >
          <LocalIcon
            name="alert-circle-outline"
            size={17}
            color={palet.bahaya}
          />
          <Text style={[gaya.teksGalat, { color: palet.bahaya }]}>
            {pesanGalat}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={Platform.OS === "web" || statusKoneksi === "menghubungkan"}
        onPress={ubahKoneksiSuara}
        style={[
          gaya.tombolSuaraUtama,
          {
            backgroundColor:
              statusKoneksi === "terputus" ? palet.utama : palet.bahaya,
          },
        ]}
      >
        <LocalIcon
          name={
            statusKoneksi === "terputus" ? "mic-outline" : "stop-circle-outline"
          }
          size={20}
          color={statusKoneksi === "terputus" ? palet.utamaTeks : "#FFFFFF"}
        />
        <Text
          style={[
            gaya.teksTombolUtama,
            {
              color: statusKoneksi === "terputus" ? palet.utamaTeks : "#FFFFFF",
            },
          ]}
        >
          {statusKoneksi === "terputus"
            ? "Mulai Bicara"
            : statusKoneksi === "menghubungkan"
              ? "Menyambungkan..."
              : "Akhiri Sesi Suara"}
        </Text>
      </Pressable>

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
            <Text
              style={{
                color: palet.teksUtama,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View
        style={[
          gaya.barisKirimTeks,
          { backgroundColor: palet.permukaan, borderColor: palet.garis },
        ]}
      >
        <TextInput
          value={inputTeks}
          onChangeText={setInputTeks}
          maxLength={20}
          placeholder="Pesan singkat (20 karakter)"
          placeholderTextColor={palet.teksRedup}
          onSubmitEditing={() => kirimPertanyaan()}
          style={[gaya.inputPesan, { color: palet.teksUtama }]}
        />
        <Pressable
          accessibilityLabel="Kirim pesan ke Sela"
          onPress={() => kirimPertanyaan()}
          style={[gaya.tombolKirim, { backgroundColor: palet.utama }]}
        >
          <LocalIcon name="send" size={16} color={palet.utamaTeks} />
        </Pressable>
      </View>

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
  teksTombolUtama: { fontSize: 15, fontWeight: "700" },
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
