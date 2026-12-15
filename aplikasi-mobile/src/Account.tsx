import { Voices } from "./Voices";
import React, { useContext, useState, useEffect } from "react";
import {
  View,
  Image,
  Pressable,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { LocalIcon, type IconName } from "./Icon";
import * as picker from "expo-image-picker";
import * as speech from "expo-speech";
import { B, T, Field, Theme, Card, Note, row, Item, open } from "./ui";
import { Profile, login, programs, faculty } from "./layanan/local";
import { say } from "./playback";
import { NativeModules } from "react-native";
export const colors = [
  ["Samudra", "#144BB2", "#DCE7FF", "#AEC9FF", "#183768"],
  ["Hutan", "#006B56", "#AAF3DC", "#72DBC2", "#004C3E"],
  ["Anggrek", "#6C3BB3", "#ECDFFF", "#D5BBFF", "#452278"],
  ["Terakota", "#9F3B18", "#FFDBCE", "#FFB598", "#702A10"],
];
function Program({ value, set }: { value: string; set: (s: string) => void }) {
  const [show, S] = useState(false);
  return (
    <>
      <B
        icon="school-outline"
        label={value || "Pilih program studi"}
        on={() => S(!show)}
      />
      {!!value && <Note>{faculty(programs.indexOf(value))}</Note>}
      {show &&
        programs.map((x, i) => (
          <React.Fragment key={x}>
            {[0, 4, 8].includes(i) && <T bold>{faculty(i)}</T>}
            <B
              selected={value === x}
              label={x}
              on={() => {
                set(x);
                S(false);
              }}
            />
          </React.Fragment>
        ))}
    </>
  );
}
export function Auth({ done }: { done: (p: Profile, key: string) => void }) {
  const c = useContext(Theme),
    [mode, M] = useState("Masuk"),
    [name, N] = useState(""),
    [email, E] = useState(""),
    [confirm, C] = useState(""),
    [remember, Memo] = useState(false),
    [pass, P] = useState(""),
    [prodi, G] = useState(""),
    [show, S] = useState(false),
    [key, K] = useState(""),
    [err, X] = useState(""),
    [busy, D] = useState(false);
  function change(x: string) {
    M(x);
    X("");
    P("");
    C("");
    S(false);
  }
  return (
    <>
      <View style={{ paddingVertical: 20, gap: 12 }}>
        <Image
          source={require("../assets/ikon.png")}
          style={{ height: 72, width: 72 }}
        />
        <T bold size={28}>
          CendekiaSpeak
        </T>
        <T size={19}>
          Dengarkan bahasa Inggris.{"\n"}Latih suaramu setiap hari.
        </T>
      </View>
      <Card>
        <T bold size={23}>
          {mode === "Pulihkan"
            ? "Pulihkan akun"
            : mode === "Masuk"
              ? "Selamat datang"
              : "Buat akun"}
        </T>
        {mode === "Daftar" && (
          <>
            <Field
              placeholder="Nama lengkap"
              value={name}
              onChangeText={N}
              autoCapitalize="words"
            />
            <Program value={prodi} set={G} />
          </>
        )}
        <Field
          placeholder="Email"
          keyboardType="email-address"
          value={email}
          onChangeText={E}
        />
        {mode === "Pulihkan" && (
          <>
            <Note>
              Gunakan kode yang disimpan saat mendaftar di perangkat ini. Kode
              tidak dikirim melalui email.
            </Note>
            <Field value={key} placeholder="Kode pemulihan" onChangeText={K} />
          </>
        )}
        <View style={{ justifyContent: "center" }}>
          <Field
            value={pass}
            onChangeText={P}
            placeholder={mode === "Pulihkan" ? "Kata sandi baru" : "Kata sandi"}
            secureTextEntry={!show}
            autoCorrect={false}
            autoCapitalize="none"
            autoComplete={
              mode === "Masuk" ? "current-password" : "new-password"
            }
            style={{ paddingRight: 108 }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={show ? "Sembunyikan sandi" : "Lihat sandi"}
            style={{
              position: "absolute",
              right: 0,
              padding: 12,
              flexDirection: "row",
              gap: 4,
              alignItems: "center",
            }}
            onPress={() => S(!show)}
          >
            <LocalIcon
              color={c.utama}
              size={24}
              name={show ? "eye-off-outline" : "eye-outline"}
            />
            <T size={14} color={c.utama}>
              {show ? "Tutup" : "Lihat"}
            </T>
          </Pressable>
        </View>
        {mode !== "Masuk" && (
          <Field
            secureTextEntry={!show}
            autoCorrect={false}
            autoCapitalize="none"
            autoComplete="new-password"
            placeholder="Ulangi kata sandi"
            value={confirm}
            onChangeText={C}
          />
        )}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            minHeight: 48,
          }}
          onPress={() => Memo(!remember)}
        >
          <LocalIcon
            name={remember ? "checkmark-circle" : "square-outline"}
            color={c.utama}
            size={26}
          />
          <T style={{ flex: 1 }}>Ingat saya di HP ini</T>
        </Pressable>
        {mode === "Masuk" ? (
          <Pressable
            accessibilityRole="button"
            style={{ paddingVertical: 10 }}
            onPress={() => change("Pulihkan")}
          >
            <T bold size={15} color={c.utama}>
              Lupa kata sandi?
            </T>
          </Pressable>
        ) : (
          <Note>Minimal 8 karakter. Simpan kode pemulihan di tempat aman.</Note>
        )}
        {!!err && <T color={c.bahaya}>{err}</T>}
        {busy && <ActivityIndicator />}
        <B
          disabled={busy}
          label={mode}
          primary
          on={async () => {
            D(true);
            X("");
            try {
              if (mode !== "Masuk" && pass !== confirm)
                throw Error("Kedua kata sandi belum sama.");
              const r = await login(
                mode,
                email,
                pass,
                name,
                prodi,
                key,
                remember,
              );
              if (r.p) done(r.p, r.recovery);
            } catch (e: any) {
              X(e.message);
            } finally {
              D(false);
            }
          }}
        />
        <B
          disabled={busy}
          label={mode === "Masuk" ? "Buat akun baru" : "Kembali ke masuk"}
          on={() => change(mode === "Masuk" ? "Daftar" : "Masuk")}
        />
      </Card>
      <Note>
        Akun dan progres hanya tersimpan di perangkat ini. Menghapus data
        aplikasi juga menghapus akun.
      </Note>
    </>
  );
}
export type Props = {
  p: Profile;
  update: (changes: Partial<Profile>) => void;
  go: (page: string) => void;
};
export function Edit({ p, update, go }: Props) {
  const [name, N] = useState(p.nama),
    [prodi, G] = useState(p.programStudi),
    [photo, F] = useState(p.photo),
    [loading, Loading] = useState(false),
    [err, X] = useState("");
  return (
    <Card>
      {photo && (
        <Image
          source={{ uri: photo }}
          style={{ width: 100, height: 100, borderRadius: 50 }}
        />
      )}
      <B
        icon="camera-outline"
        disabled={loading}
        label={loading ? "Menyiapkan foto…" : "Pilih foto dari galeri"}
        on={async () => {
          try {
            Loading(true);
            X("");
            if (Platform.OS === "android") {
              const image = await NativeModules.ProfilePhoto.choose();
              if (image) F(image);
              return;
            }
            const result = await picker.launchImageLibraryAsync({
              allowsEditing: false,
              quality: 1,
              mediaTypes: ["images"],
              base64: Platform.OS === "ios",
            });
            if (result.canceled) return;
            const a = result.assets[0];
            let data: string;
            if (Platform.OS === "web") {
              const img = document.createElement("img");
              img.src = a.uri;
              await img.decode();
              const canvas = document.createElement("canvas");
              canvas.width = canvas.height = 420;
              const ctx = canvas.getContext("2d")!;
              const side = Math.min(img.width, img.height);
              ctx.drawImage(
                img,
                (img.width - side) / 2,
                (img.height - side) / 2,
                side,
                side,
                0,
                0,
                420,
                420,
              );
              data = canvas.toDataURL("image/jpeg", 0.85);
            } else if (a.base64) data = "data:image/jpeg;base64," + a.base64;
            else throw Error();
            if (!data || data.length > 900000) throw Error();
            F(data);
          } catch (e: any) {
            X(
              ["PICK", "BUSY", "PHOTO"].includes(e?.code)
                ? e.message
                : "Foto tidak dapat dibuka. Pilih gambar JPG atau PNG di galeri HP.",
            );
          } finally {
            Loading(false);
          }
        }}
      />
      {photo && <Note>Ketuk Simpan perubahan untuk memakai foto ini.</Note>}
      {photo && <B label="Hapus foto" on={() => F(undefined)} />}
      {!!err && <T>{err}</T>}
      <Note>Nama lengkap</Note>
      <Field
        value={name}
        onChangeText={N}
        placeholder="Arif Triyana"
        autoCapitalize="words"
      />
      <Program value={prodi} set={G} />
      <Note>Email akun · {p.email}</Note>
      <B
        disabled={loading || name.trim().length < 2}
        primary
        label="Simpan perubahan"
        on={() => {
          update({ nama: name.trim(), programStudi: prodi, photo });
          go("Profil");
        }}
      />
    </Card>
  );
}
export function Settings({ p, update }: Props) {
  const [voices, V] = useState<speech.Voice[]>([]),
    [err, X] = useState("");
  useEffect(() => {
    const load = () =>
      speech
        .getAvailableVoicesAsync()
        .then((v) => V(v.filter((x) => /^en[-_]/i.test(x.language))))
        .catch(() => X("Daftar suara tidak tersedia."));
    void load();
    const timer = setTimeout(load, 1200);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <Card>
        <T bold size={19}>
          Tampilan
        </T>
        <B
          selected={!!p.dark}
          icon="moon-outline"
          label="Mode gelap"
          on={() => update({ dark: !p.dark })}
        />
        <B
          selected={!!p.contrast}
          icon="contrast"
          label="Kontras tinggi"
          on={() => update({ contrast: !p.contrast })}
        />
        <Note>
          Kontras tinggi memakai biru dan kuning. Tanda centang menunjukkan
          pilihan aktif.
        </Note>
        {colors.map(([label, color], i) => (
          <View key={label} style={row}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: color,
              }}
            />
            <View style={{ flex: 1 }}>
              <B
                selected={i === (p.color || 0)}
                label={label}
                on={() => update({ color: i, contrast: false })}
              />
            </View>
          </View>
        ))}
      </Card>
      <Card>
        <T bold size={19}>
          Suara latihan
        </T>
        <Note>
          Ketuk Contoh untuk mendengar suara. Ketuk Pilih untuk memakainya saat
          latihan. Suara Sela tetap sama.
        </Note>
        <B
          label="Bicara lebih lambat"
          selected={!!p.slow}
          on={() => update({ slow: !p.slow })}
        />
        <Voices
          voices={voices}
          p={p}
          select={(voice) => update({ voice })}
          preview={(voice) => {
            X("");
            void say(
              "Hello! Let’s practice English together.",
              { ...p, voice },
              undefined,
              () => X("Suara ini tidak tersedia."),
              "voice:" + voice,
            );
          }}
        />
        {!voices.length && (
          <Note>
            Tambahkan suara bahasa Inggris melalui setelan teks ke ucapan di
            perangkat.
          </Note>
        )}
        {!!err && <T>{err}</T>}
      </Card>
    </>
  );
}
export function Report() {
  const [description, D] = useState("");
  const body = encodeURIComponent(
    "CendekiaSpeak 1.0 · " +
      Platform.OS +
      " " +
      Platform.Version +
      "\n" +
      description,
  );
  return (
    <Card>
      <T bold>Laporkan kendala</T>
      <Note>
        Ceritakan langkah, hasil yang muncul, dan hasil yang kamu harapkan.
        Jangan sertakan kata sandi atau kode pemulihan.
      </Note>
      <Field
        placeholder="Apa yang terjadi?"
        multiline
        style={{ minHeight: 130, textAlignVertical: "top" }}
        value={description}
        onChangeText={D}
      />
      <B
        label="hairift@gmail.com"
        icon="mail"
        on={() =>
          open(
            "mailto:hairift@gmail.com?subject=CendekiaSpeak%201.0&body=" + body,
          )
        }
      />
      <B
        label="WhatsApp · 089694840943"
        icon="logo-whatsapp"
        on={() => open("https://wa.me/6289694840943?text=" + body)}
      />
      <Note>Periksa draf sebelum mengirim.</Note>
    </Card>
  );
}
