// Klien langsung Sela AI Cloud (OTA + WebSocket Opus) langsung dari HP Android tanpa server laptop.
const URL_OTA_CLOUD = "https://api.tenclass.net/xiaozhi/ota/";
const MAC_GURU_INGGRIS = "00:00:00:00:00:dd";
const ID_KLIEN_TETAP = "8c7b3f5e-4f2d-5a1b-9c8e-7d6f5a4b3c2d";

const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\s.!?,:;'’"-]+/g, "");
function brand(text: string) {
  return text.replace(/xiao\s*zhi|小智|虾哥/gi, "Sela").trim();
}
function arrayBufferKeB64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const huruf =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let hasil = "";
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    hasil +=
      huruf[(n >> 18) & 63] +
      huruf[(n >> 12) & 63] +
      huruf[(n >> 6) & 63] +
      huruf[n & 63];
  }
  if (i < bytes.length) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const n = (a << 16) | (b << 8);
    hasil += huruf[(n >> 18) & 63] + huruf[(n >> 12) & 63];
    hasil += i + 1 < bytes.length ? huruf[(n >> 6) & 63] : "=";
    hasil += "=";
  }
  return hasil;
}

function b64KeUint8(b64: string): Uint8Array {
  const huruf =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bersih = b64.replace(/=+$/, "");
  const panjang = Math.floor((bersih.length * 3) / 4);
  const keluar = new Uint8Array(panjang);
  let pos = 0;
  for (let i = 0; i < bersih.length; i += 4) {
    const c1 = huruf.indexOf(bersih[i]);
    const c2 = huruf.indexOf(bersih[i + 1]);
    const c3 = i + 2 < bersih.length ? huruf.indexOf(bersih[i + 2]) : 0;
    const c4 = i + 3 < bersih.length ? huruf.indexOf(bersih[i + 3]) : 0;
    const gabung = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (pos < panjang) keluar[pos++] = (gabung >> 16) & 255;
    if (pos < panjang) keluar[pos++] = (gabung >> 8) & 255;
    if (pos < panjang) keluar[pos++] = gabung & 255;
  }
  return keluar;
}

export interface PenanganSelaCloud {
  saatStatus: (status: "terputus" | "menghubungkan" | "terhubung") => void;
  saatBicara: (aktif: boolean) => void;
  saatTranskripPengguna: (teks: string) => void;
  saatTranskripSela: (teks: string) => void;
  saatOpusMasuk: (dataB64: string, sampleRate: number) => void;
  saatGalat: (pesan: string) => void;
}

// React Native mendukung argumen ke-3 headers pada WebSocket native Android/iOS
type WebSocketNativeCtor = new (
  url: string,
  protocols?: string | string[] | null,
  options?: { headers?: Record<string, string> },
) => WebSocket;

export class KlienSelaCloudLangsung {
  private ws: WebSocket | null = null;
  private idSesi = "";
  private sentAt = 0;
  private echo = "";
  private lastCaption = "";
  private sampleRateKeluar = 24000;

  private penangan: PenanganSelaCloud;

  constructor(penangan: PenanganSelaCloud) {
    this.penangan = penangan;
  }

  private generation = 0;
  async hubungkan(): Promise<boolean> {
    this.putuskan();
    const generation = this.generation;
    this.penangan.saatStatus("menghubungkan");
    try {
      const resp = await fetch(URL_OTA_CLOUD, {
        method: "POST",
        headers: {
          "Device-Id": MAC_GURU_INGGRIS,
          "Client-Id": ID_KLIEN_TETAP,
          "Content-Type": "application/json",
          "Accept-Language": "en-US",
        },
        body: JSON.stringify({
          application: { version: "1.1.0" },
          board: {
            type: "cendekiaspeak-mobile",
            name: "CendekiaSpeak Mobile",
            mac_addr: MAC_GURU_INGGRIS,
          },
        }),
      });
      if (!resp.ok) {
        throw new Error(
          "Layanan cloud Sela AI sedang sibuk. Coba lagi sebentar.",
        );
      }
      const ota = await resp.json();
      if (generation !== this.generation) return false;
      const wsUrl = ota?.websocket?.url;
      const wsToken = ota?.websocket?.token || "";
      if (!wsUrl?.startsWith("wss://")) {
        throw new Error("Alamat saluran suara Sela AI tidak ditemukan.");
      }

      const WsCtor = WebSocket as unknown as WebSocketNativeCtor;
      const ws = new WsCtor(wsUrl, null, {
        headers: {
          Authorization: `Bearer ${wsToken}`,
          "Protocol-Version": "1",
          "Device-Id": MAC_GURU_INGGRIS,
          "Client-Id": ID_KLIEN_TETAP,
        },
      });
      ws.binaryType = "arraybuffer";
      this.ws = ws;

      return await new Promise<boolean>((selesai) => {
        const batas = setTimeout(() => {
          this.penangan.saatGalat(
            "Waktu koneksi ke Sela AI Cloud habis. Periksa koneksi internet Anda.",
          );
          this.putuskan();
          selesai(false);
        }, 12000);

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "hello",
              version: 1,
              features: { mcp: false, consistent_sample_rate: false },
              transport: "websocket",
              audio_params: {
                format: "opus",
                sample_rate: 16000,
                channels: 1,
                frame_duration: 60,
              },
            }),
          );
        };

        ws.onmessage = (ev) => {
          if (ws !== this.ws) return;
          if (ev.data instanceof ArrayBuffer) {
            if (ev.data.byteLength > 0) {
              this.penangan.saatOpusMasuk(
                arrayBufferKeB64(ev.data),
                this.sampleRateKeluar,
              );
            }
            return;
          }
          if (typeof ev.data !== "string") return;
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === "hello") {
              clearTimeout(batas);
              this.idSesi = msg.session_id || "";
              this.sampleRateKeluar = msg.audio_params?.sample_rate || 24000;
              ws.send(
                JSON.stringify({
                  session_id: this.idSesi,
                  type: "listen",
                  state: "start",
                  mode: "realtime",
                }),
              );
              this.penangan.saatStatus("terhubung");
              selesai(true);
              return;
            }
            this.tanganiPesanJson(msg);
          } catch {}
        };

        ws.onerror = () => {
          clearTimeout(batas);
          this.penangan.saatGalat(
            "Koneksi suara Sela AI terganggu. Pastikan internet aktif.",
          );
          this.putuskan();
          selesai(false);
        };

        ws.onclose = () => {
          selesai(false);
          if (ws !== this.ws) {
            clearTimeout(batas);
            return;
          }
          clearTimeout(batas);
          this.ws = null;
          this.penangan.saatBicara(false);
          this.penangan.saatStatus("terputus");
        };
      });
    } catch (galat) {
      this.penangan.saatGalat(
        galat instanceof Error
          ? galat.message
          : "Gagal terhubung ke Sela AI Cloud.",
      );
      this.putuskan();
      return false;
    }
  }

  private tanganiPesanJson(msg: Record<string, unknown>): void {
    const tipe = String(msg.type || "");
    const status = String(msg.state || "");
    const teksMentah = String(msg.text || "");

    if (tipe === "stt" && teksMentah) {
      if (
        this.echo &&
        Date.now() - this.sentAt < 12000 &&
        normalize(teksMentah) === this.echo
      )
        return;
      this.echo = "";
      this.lastCaption = "";
      this.penangan.saatTranskripPengguna(teksMentah);
      return;
    }

    if (tipe === "tts") {
      if (status === "start") {
        if (typeof msg.sample_rate === "number") {
          this.sampleRateKeluar = msg.sample_rate;
        }
        this.penangan.saatBicara(true);
      } else if (status === "sentence_start" && teksMentah) {
        const caption = brand(teksMentah);
        if (caption && caption !== this.lastCaption)
          this.penangan.saatTranskripSela(caption);
        this.lastCaption = caption;
      } else if (status === "stop") {
        this.lastCaption = "";
        this.echo = "";
        this.penangan.saatBicara(false);
      }
    }
  }
  kirimOpusMikrofon(dataB64: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      const bytes = b64KeUint8(dataB64);
      this.ws.send(bytes.buffer);
    } catch {}
  }

  kirimPemicuTeks(teks: string): void {
    const bersih = teks.trim();
    if (!bersih) return;

    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.penangan.saatGalat(
        "Ketuk Mulai Bicara terlebih dahulu agar Sela AI aktif.",
      );
      return;
    }

    // Protokol cloud detect menerima frasa pendek (<= 20 karakter); kalimat panjang cukup diucapkan lewat mikrofon
    const singkat = bersih.length <= 20 ? bersih : bersih.slice(0, 20).trim();
    if (this.echo === normalize(singkat) && Date.now() - this.sentAt < 1000)
      return;
    this.ws.send(
      JSON.stringify({
        session_id: this.idSesi,
        type: "listen",
        state: "detect",
        text: singkat,
      }),
    );
    this.echo = normalize(singkat);
    this.sentAt = Date.now();
    this.lastCaption = "";
    this.penangan.saatTranskripPengguna(singkat);
  }

  kirimBatal(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(
        JSON.stringify({ session_id: this.idSesi, type: "abort", reason: "" }),
      );
    } catch {}
  }

  putuskan(): void {
    this.generation++;
    this.echo = "";
    this.lastCaption = "";
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.idSesi = "";

    this.penangan.saatBicara(false);
    this.penangan.saatStatus("terputus");
  }
}
