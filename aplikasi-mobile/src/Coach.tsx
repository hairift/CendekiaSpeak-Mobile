import React, { useRef, useState, useEffect } from "react";
import {
  NativeModules,
  DeviceEventEmitter,
  Platform,
  AppState,
} from "react-native";
import { Audio } from "expo-av";
import { B, Card, Note, T } from "./ui";
import { compare } from "./score";
const engine = NativeModules.SpeechCoach;
type Result = { kind: string; text: string };
export function Coach({
  text,
  lock,
  disabled,
  listen,
}: {
  text: string;
  lock: (x: boolean) => void;
  disabled: boolean;
  listen: () => void;
}) {
  const [result, R] = useState<Result>({ kind: "idle", text: "" });
  const alive = useRef(true),
    web = useRef<any>(null),
    running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  function end() {
    clearTimeout(timer.current);
    running.current = false;
    lock(false);
  }
  function receive(r: Result) {
    if (!alive.current || !running.current) return;
    R(r);
    if (["final", "error"].includes(r.kind)) end();
  }
  function cancel() {
    running.current = false;
    clearTimeout(timer.current);
    engine?.cancel();
    web.current?.abort();
  }
  useEffect(() => {
    alive.current = true;
    const listener = DeviceEventEmitter.addListener("speechCoach", receive);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background" && running.current) {
        cancel();
        end();
        R({ kind: "idle", text: "" });
      }
    });
    return () => {
      alive.current = false;
      listener.remove();
      sub.remove();
      cancel();
    };
  }, []);
  async function begin() {
    if (running.current) return;
    running.current = true;
    lock(true);
    R({ kind: "starting", text: "" });
    timer.current = setTimeout(() => {
      receive({
        kind: "error",
        text: "Batas waktu selesai. Coba satu kalimat pendek.",
      });
      cancel();
    }, 35000);
    try {
      if (Platform.OS === "web") {
        const W = window as any,
          API = W.SpeechRecognition || W.webkitSpeechRecognition;
        if (!API) throw Error();
        const r = (web.current = new API());
        r.lang = "en-US";
        r.interimResults = true;
        r.onresult = (e: any) => {
          if (web.current === r)
            receive({
              kind: e.results[0].isFinal ? "final" : "partial",
              text: e.results[0][0].transcript,
            });
        };
        r.onerror = r.onend = () => {
          if (web.current === r)
            receive({
              kind: "error",
              text: "Ucapan belum terbaca. Periksa mikrofon dan koneksi.",
            });
        };
        r.onstart = () => receive({ kind: "ready", text: "" });
        r.start();
      } else {
        if (!engine) throw Error();
        if (!(await Audio.requestPermissionsAsync()).granted) {
          receive({
            kind: "error",
            text: "Izinkan mikrofon di pengaturan HP.",
          });
          return;
        }
        if (alive.current && running.current) engine.listen();
      }
    } catch {
      receive({
        kind: "error",
        text: "Pengenal suara tidak tersedia. Kamu tetap bisa merekam jawaban.",
      });
    }
  }
  const score = compare(text, result.text),
    active = ["starting", "ready", "partial"].includes(result.kind);
  return (
    <Card>
      <T bold>Latihan menirukan kalimat</T>
      <T>{text}</T>
      <Note>
        Ucapkan kalimat di atas. Layanan pengenal suara HP dapat memproses audio
        melalui internet. Persentase menunjukkan kecocokan kata dan urutan,
        bukan nilai aksen.
      </Note>
      <B
        disabled={disabled || active}
        label="Dengar contoh"
        on={listen}
        icon="volume-high"
      />
      <B
        disabled={disabled}
        icon={active ? "stop" : "mic"}
        primary
        label={active ? "Akhiri ucapan" : "Cek ucapan saya"}
        on={() => {
          if (active) {
            engine?.finish();
            web.current?.stop();
          } else void begin();
        }}
      />
      {result.kind === "starting" && <Note>Menyiapkan mikrofon…</Note>}
      {result.kind === "ready" && <T>Silakan bicara sekarang.</T>}
      {result.kind === "error" && <T>{result.text}</T>}
      {["partial", "final"].includes(result.kind) && (
        <>
          <Note>Yang terdengar</Note>
          <T>{result.text}</T>
          <T bold size={20}>
            {score.percent}% cocok
            {result.kind === "partial" ? " · sementara" : ""}
          </T>
          {result.kind === "final" && (
            <>
              {!!score.missed.length && (
                <T>Latih kembali kata ini · {score.missed.join(", ")}</T>
              )}
              {!!score.extra.length && (
                <T>Kata tambahan · {score.extra.join(", ")}</T>
              )}
              {score.percent === 100 && <T>Semua kata sesuai urutan contoh.</T>}
            </>
          )}
        </>
      )}
    </Card>
  );
}
