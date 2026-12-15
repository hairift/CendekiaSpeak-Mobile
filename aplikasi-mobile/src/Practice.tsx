import { Coach } from "./Coach";
import React, { useEffect, useRef, useState } from "react";
import { Video, Audio, ResizeMode } from "expo-av";
import * as speech from "expo-speech";
import { View, Platform } from "react-native";
import { B, T, Card, Note, open } from "./ui";
import { lessons, level } from "./data/lessons";
import { Profile } from "./layanan/local";
import clips from "./data/clips.json";
export type Media = {
  title: string;
  url: string;
  page: string;
  credit?: string;
  lines?: (typeof clips)[0]["lines"];
};
let serial = 0;
export function stop() {
  serial++;
  void speech.stop();
}
export async function say(
  text: string,
  p: Profile,
  end?: () => void,
  fail?: () => void,
) {
  const id = ++serial;
  try {
    await speech.stop();
    if (id === serial)
      speech.speak(text, {
        language: "en-US",
        voice: p.voice || undefined,
        rate: p.slow ? 0.73 : 0.92,
        onDone: () => {
          if (id === serial) end?.();
        },
        onError: () => fail?.(),
      });
  } catch {
    fail?.();
  }
}
export function Player({
  m,
  podcast,
  mark,
}: {
  m: Media;
  podcast: boolean;
  mark: () => void;
}) {
  const ref = useRef<Video>(null),
    limit = useRef(0),
    elapsed = useRef(0),
    last = useRef(0),
    marked = useRef(false);
  const [pos, P] = useState(0),
    [cc, C] = useState(true),
    [error, E] = useState(false),
    [slow, S] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const clock = (sec: number) =>
    Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
  const line = m.lines?.find((x) => pos >= x.mulai && pos < x.selesai);
  async function segment(start: number, end: number) {
    limit.current = end;
    try {
      await ref.current?.setStatusAsync({
        positionMillis: Math.round(start * 1000),
        shouldPlay: true,
      });
    } catch {
      E(true);
    }
  }
  return (
    <>
      <T size={22} bold>
        {m.title}
      </T>
      <Note>
        {m.credit ||
          (podcast
            ? "BBC Learning English · 6 Minute English"
            : "VOA Learning English · Teks mengikuti video sumber")}
      </Note>
      <View
        style={{
          backgroundColor: "#101623",
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        <Video
          ref={ref}
          style={
            podcast
              ? { width: 1, height: 1, position: "absolute", opacity: 0 }
              : { width: "100%", aspectRatio: 16 / 9 }
          }
          source={{ uri: m.url }}
          resizeMode={ResizeMode.CONTAIN}
          useNativeControls={!podcast}
          progressUpdateIntervalMillis={100}
          onError={() => E(true)}
          onPlaybackStatusUpdate={(s) => {
            if (!s.isLoaded) return;
            setPlaying(s.isPlaying);
            setDuration((s.durationMillis || 0) / 1000);
            const seconds = s.positionMillis / 1000;
            if (
              s.isPlaying &&
              seconds > last.current &&
              seconds - last.current < 0.8
            )
              elapsed.current += seconds - last.current;
            last.current = seconds;
            if (
              !marked.current &&
              elapsed.current >=
                Math.min(10, (s.durationMillis || 20000) / 2000)
            ) {
              marked.current = true;
              mark();
            }
            if (limit.current && seconds >= limit.current) {
              limit.current = 0;
              void ref.current?.pauseAsync();
            }
            P(seconds);
          }}
        />
        {podcast && (
          <View style={{ padding: 18, gap: 12 }}>
            <T bold color="#fff">
              {clock(pos)} / {clock(duration)}
            </T>
            <View
              style={{ height: 6, backgroundColor: "#465469", borderRadius: 4 }}
            >
              <View
                style={{
                  height: 6,
                  backgroundColor: "#79DBCF",
                  borderRadius: 4,
                  width: duration
                    ? ((Math.min(100, (100 * pos) / duration) + "%") as any)
                    : 0,
                }}
              />
            </View>
            <B
              label={playing ? "Jeda podcast" : "Putar podcast"}
              icon={playing ? "pause" : "play"}
              on={async () => {
                try {
                  const player = ref.current;
                  if (!player) return;
                  if (playing) await player.pauseAsync();
                  else if (duration && pos >= duration - 0.1)
                    await player.replayAsync();
                  else await player.playAsync();
                } catch {
                  E(true);
                }
              }}
            />
          </View>
        )}
        {cc && m.lines && (
          <View
            accessible
            accessibilityLiveRegion="polite"
            style={{ padding: 12, minHeight: 86 }}
          >
            <T color="#fff" bold>
              {line?.inggris || "…"}
            </T>
            <T size={14} color="#c1d9ff">
              {line?.indonesia}
            </T>
          </View>
        )}
      </View>
      {error && <T>Pemutaran gagal. Periksa internet atau buka sumber asli.</T>}
      <B
        label={slow ? "Kecepatan normal" : "Perlambat ke 0,75×"}
        icon="speedometer-outline"
        on={async () => {
          try {
            await ref.current?.setRateAsync(slow ? 1 : 0.75, true);
            S(!slow);
          } catch {
            E(true);
          }
        }}
      />
      {m.lines && (
        <B
          label={cc ? "Sembunyikan teks" : "Tampilkan teks dua bahasa"}
          icon="chatbox-outline"
          on={() => C(!cc)}
        />
      )}
      <Card>
        <T bold>Simak dua kali</T>
        <T>
          Temukan ide utama tanpa membaca. Putar ulang satu bagian, tirukan
          intonasinya, lalu ceritakan kembali dalam dua kalimat.
        </T>
        <B
          label="Ulang 8 detik terakhir"
          on={() => segment(Math.max(0, pos - 8), Math.max(8, pos))}
          icon="play-back"
        />
      </Card>
      {m.page && (
        <B
          label="Buka sumber asli"
          icon="open-outline"
          on={() => open(m.page)}
        />
      )}
      {cc &&
        m.lines?.map((l, i) => (
          <Card key={i} tint={line === l}>
            <B
              selected={line === l}
              icon="play"
              label={
                (line === l ? "Sedang diputar" : "Putar bagian") +
                " · " +
                Math.floor(l.mulai / 60) +
                ":" +
                String(Math.floor(l.mulai % 60)).padStart(2, "0")
              }
              on={() => segment(l.mulai, l.selesai)}
            />
            <Note>Bahasa Inggris</Note>
            <T bold size={18}>
              {l.inggris}
            </T>
            <View
              style={{
                borderTopWidth: 1,
                borderColor: "#8995aa",
                paddingTop: 10,
                gap: 5,
              }}
            >
              <Note>Terjemahan Indonesia</Note>
              <T>{l.indonesia}</T>
            </View>
          </Card>
        ))}
    </>
  );
}
export function Lesson({
  i,
  p,
  finish,
}: {
  i: number;
  p: Profile;
  finish: () => void;
}) {
  const [title, text, q, a, b, key, prompt] = lessons[i];
  const [coaching, lock] = useState(false),
    sample = text.match(/^[^.!?]+[.!?]?/)?.[0] || text;
  const [heard, H] = useState(false),
    [answer, A] = useState(""),
    [show, S] = useState(false),
    [error, E] = useState(""),
    [recording, R] = useState(false),
    [busy, D] = useState(false),
    [uri, U] = useState(""),
    [played, L] = useState(false);
  const rec = useRef<Audio.Recording>(),
    sound = useRef<Audio.Sound>(),
    active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
      stop();
      void rec.current?.stopAndUnloadAsync().catch(() => {});
      void sound.current?.unloadAsync();
    },
    [],
  );
  async function toggle() {
    D(true);
    E("");
    stop();
    try {
      await sound.current?.unloadAsync();
      sound.current = undefined;
      if (rec.current) {
        const r = rec.current;
        rec.current = undefined;
        R(false);
        const s = await r.stopAndUnloadAsync();
        if (s.durationMillis < 1200)
          throw Error("Coba ucapkan satu kalimat lengkap.");
        U(r.getURI() || "");
      } else {
        if (!(await Audio.requestPermissionsAsync()).granted)
          throw Error("Izinkan mikrofon di pengaturan perangkat.");
        if (!active.current) return;
        const { recording: r } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY,
        );
        if (!active.current) {
          await r.stopAndUnloadAsync();
          return;
        }
        rec.current = r;
        R(true);
        U("");
        L(false);
      }
    } catch (e) {
      E(e instanceof Error ? e.message : "Mikrofon tidak tersedia.");
    } finally {
      D(false);
    }
  }
  async function replay() {
    try {
      stop();
      await sound.current?.unloadAsync();
      const x = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        (s) => {
          if (s.isLoaded && s.didJustFinish) L(true);
        },
      );
      if (active.current) sound.current = x.sound;
      else await x.sound.unloadAsync();
    } catch {
      E("Coba rekam kembali.");
    }
  }
  return (
    <>
      <Note>{level(i)}</Note>
      <T bold size={29}>
        {title}
      </T>
      <Card tint>
        <T bold>1 Dengarkan percakapan</T>
        <B
          disabled={coaching || busy || recording}
          primary
          icon="volume-high"
          label={heard ? "Dengarkan lagi" : "Putar audio"}
          on={() => {
            E("");
            void say(
              text,
              p,
              () => H(true),
              () => E("Pasang suara bahasa Inggris di pengaturan perangkat."),
            );
          }}
        />
        <T>{q}</T>
        {[a, b].map((x, j) => (
          <B
            key={x}
            disabled={coaching || !heard || recording}
            label={x}
            selected={answer === String(j)}
            on={() => A(String(j))}
          />
        ))}
        {answer !== "" && (
          <T bold>
            {answer === key
              ? "Tepat. Sekarang coba jawab dengan suaramu."
              : "Belum tepat. Dengarkan detailnya lagi."}
          </T>
        )}
        <B
          label={show ? "Tutup transkrip" : "Baca transkrip"}
          on={() => S(!show)}
        />
        {show && <T>{text}</T>}
        {lessons[i][7] && <Note>Tatoeba · {lessons[i][7]} · CC BY 2.0 FR</Note>}
      </Card>
      {answer === key && (
        <Coach
          text={sample}
          lock={(v) => {
            if (v) {
              stop();
              void sound.current?.stopAsync().catch(() => {});
            }
            lock(v);
          }}
          disabled={recording || busy}
          listen={() =>
            void say(sample, p, undefined, () =>
              E("Contoh suara tidak tersedia."),
            )
          }
        />
      )}
      <Card>
        <T bold>2 Giliranmu berbicara</T>
        <T>{prompt}</T>
        <Note>
          Rekaman sementara di perangkat. Dengarkan kembali untuk memeriksa
          kejelasan dan kelancaran.
        </Note>
        <B
          disabled={coaching || busy || answer !== key}
          primary
          label={recording ? "Hentikan rekaman" : "Rekam jawaban"}
          icon={recording ? "stop" : "mic"}
          on={toggle}
        />
        {!!uri && (
          <B
            disabled={coaching || recording || busy}
            label="Dengar rekaman saya"
            icon="play"
            on={replay}
          />
        )}
        {played && (
          <B
            disabled={coaching || recording || answer !== key}
            label="Selesaikan unit"
            on={finish}
            primary
          />
        )}
      </Card>
      {!!error && <T>{error}</T>}
    </>
  );
}
