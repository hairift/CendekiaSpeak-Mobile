import db from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as Secure from "expo-secure-store";
import { Platform } from "react-native";
import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";
export const programs = [
  "Teknik Informatika",
  "Sistem Informasi",
  "Desain Komunikasi Visual",
  "D3 Manajemen Informatika",
  "Akuntansi",
  "Bisnis Digital",
  "Manajemen",
  "D3 Manajemen Bisnis",
  "Pendidikan Kepelatihan Olahraga",
  "Pendidikan Matematika",
  "Lainnya",
];
export const faculty = (i: number) =>
  i < 0 || i >= 10
    ? "Lainnya"
    : i < 4
      ? "Teknologi Informasi"
      : i < 8
        ? "Ekonomi dan Bisnis"
        : "Pendidikan dan Sains";
export type Profile = {
  nama: string;
  email: string;
  programStudi: string;
  photo?: string;
  voice?: string;
  dark?: boolean;
  color?: number;
  contrast?: boolean;
  slow?: boolean;
  stars: string[];
  events: Record<string, string[]>;
};
const accounts = "cendekiaspeak_akun_daftar_v2",
  session = "cs.session4";
const read = async (key: string) =>
  JSON.parse((await db.getItem(key)) || "null");
export const logout = () =>
  Platform.OS === "web"
    ? db.removeItem(session)
    : Secure.deleteItemAsync(session);
export async function restore(email?: string): Promise<Profile | null> {
  const id =
    email ||
    (Platform.OS === "web"
      ? await db.getItem(session)
      : await Secure.getItemAsync(session));
  if (!id) return null;
  const account = ((await read(accounts)) || []).find(
    (a: any) => a.email?.trim().toLowerCase() === id,
  );
  if (!account) return null;
  const old = await read("cendekiaspeak_data_user_v2_" + id).catch(() => null);
  return {
    nama: account.nama,
    programStudi: account.programStudi,
    email: id,
    stars: (Array.isArray(old?.kartuKosakata) ? old.kartuKosakata : []).map(
      (x: any) => x?.kata,
    ),
    events: {},
    ...(await read("cs4:" + id)),
  };
}
let queue = Promise.resolve();
export function save(p: Profile) {
  queue = queue
    .catch(() => {})
    .then(() => db.setItem("cs4:" + p.email, JSON.stringify(p)));
  return queue;
}
function legacy(email: string, kataSandi: string) {
  const bahan = "ucic_cs_2026::" + email.toLowerCase() + "::" + kataSandi;
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < bahan.length; i++) {
    const ch = bahan.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}
async function digest(password: string, salt: string) {
  if (Platform.OS !== "web")
    return Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      salt + password,
    );
  return bytesToHex(
    await pbkdf2Async(sha256, password, salt, { c: 120000, dkLen: 32 }),
  );
}
async function secret(salt: string, create = false) {
  if (Platform.OS === "web") return salt;
  const key = "cs." + salt;
  if (create)
    await Secure.setItemAsync(key, bytesToHex(Crypto.getRandomBytes(32)));
  const pepper = await Secure.getItemAsync(key);
  if (!pepper) throw Error("Kunci perangkat tidak tersedia.");
  return pepper + salt;
}
export async function login(
  mode: string,
  id: string,
  password: string,
  nama: string,
  programStudi: string,
  code: string,
  remember = true,
) {
  const email = id.trim().toLowerCase(),
    list = (await read(accounts)) || [];
  let a = list.find((x: any) => x.email?.trim().toLowerCase() === email);
  if (!/^\S+@\S+\.\S+$/.test(email)) throw Error("Periksa alamat email.");
  if (mode !== "Daftar" && !a)
    throw Error(
      "Email belum terdaftar pada instalasi ini. Akun hanya ada di HP tempat kamu mendaftar selama data aplikasi masih tersimpan.",
    );
  if (mode === "Daftar") {
    if (a) throw Error("Email sudah terdaftar di perangkat ini.");
    if (nama.trim().length < 2 || !programStudi)
      throw Error("Isi nama dan pilih program studi.");
    a = { email, nama: nama.trim(), programStudi };
    list.push(a);
  } else if (
    !a ||
    (mode === "Pulihkan"
      ? !a.recovery || (await digest(code.trim(), email)) !== a.recovery
      : a.sandiHash !==
        (a.salt
          ? await digest(password, await secret(a.salt))
          : legacy(email, password)))
  )
    throw Error(
      "Email atau " +
        (mode === "Pulihkan" ? "kode pemulihan" : "kata sandi") +
        " tidak cocok.",
    );
  let recovery = "";
  if (!a.salt || mode === "Pulihkan") {
    if (mode !== "Masuk" && password.length < 8)
      throw Error("Gunakan minimal 8 karakter.");
    recovery = bytesToHex(Crypto.getRandomBytes(12));
    a.salt = bytesToHex(Crypto.getRandomBytes(16));
    a.sandiHash = await digest(password, await secret(a.salt, true));
    a.recovery = await digest(recovery, email);
    await db.setItem(accounts, JSON.stringify(list));
    if (!(await read(accounts))?.some((x: any) => x.sandiHash === a.sandiHash))
      throw Error("Akun belum tersimpan. Periksa ruang penyimpanan HP.");
  }
  await db.removeItem("cendekiaspeak_sesi_email_v2");
  if (!remember) await logout();
  else if (Platform.OS === "web") await db.setItem(session, email);
  else await Secure.setItemAsync(session, email);
  return { p: await restore(email), recovery };
}
