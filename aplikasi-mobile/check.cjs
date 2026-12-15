const assert = require("node:assert/strict");
const ts = require("typescript"),
  fs = require("fs");
function load(file, stubs = {}) {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const out = {};
  new Function("exports", "require", code)(out, (n) => stubs[n] || require(n));
  return out;
}
const clip = require("./src/data/clips.json"),
  video = require("./src/data/voa.json"),
  audio = require("./src/data/bbc.json");
const media = [...clip, ...video, ...audio];
assert.equal(new Set(media.map((x) => x.url)).size, media.length);
assert.equal(clip.length + video.length, 1000);
assert(media.every((m) => m.title && m.url.startsWith("https://")));
clip.forEach((c) => {
  assert(c.lines.length);
  c.lines.forEach((l) =>
    assert(l.mulai >= 0 && l.selesai > l.mulai && l.inggris && l.indonesia),
  );
});
const { lessons } = load("src/data/lessons.ts");
assert.equal(lessons.length, 18);
lessons.forEach((x) => assert(x.length === 7 && ["0", "1"].includes(x[5])));
const { KlienSelaCloudLangsung } = load("src/layanan/selaCloudAi.ts");
let replies = [],
  sent = [];
const sela = new KlienSelaCloudLangsung({
  saatTranskripPengguna() {},
  saatTranskripSela: (x) => replies.push(x),
  saatBicara() {},
});
global.WebSocket = { OPEN: 1 };
sela.ws = { readyState: 1, send: (m) => sent.push(JSON.parse(m)) };
sela.kirimPemicuTeks("Hi Sela!");
sela.tanganiPesanJson({ type: "stt", text: "What is your name?" });
assert.equal(sent.length, 1);
assert.equal(replies.length, 0);
sela.tanganiPesanJson({
  type: "tts",
  state: "sentence_start",
  text: "I'm Sela.",
});
assert.deepEqual(replies, ["I'm Sela."]);
const data = new Map(),
  vault = new Map(),
  crypto = require("node:crypto");
const { login, restore, logout, save } = load("src/layanan/local.ts", {
  "react-native": { Platform: { OS: "android" } },
  "@react-native-async-storage/async-storage": {
    default: {
      getItem: (k) => data.get(k),
      setItem: (k, v) => data.set(k, v),
      removeItem: (k) => data.delete(k),
    },
  },
  "expo-secure-store": {
    getItemAsync: (k) => vault.get(k),
    setItemAsync: (k, v) => vault.set(k, v),
    deleteItemAsync: (k) => vault.delete(k),
  },
  "expo-crypto": {
    CryptoDigestAlgorithm: { SHA256: "sha256" },
    getRandomBytes: crypto.randomBytes,
    digestStringAsync: (alg, s) =>
      crypto.createHash(alg).update(s).digest("hex"),
  },
});
(async () => {
  const email = "demo@example.org",
    pw = "demo-test";
  const { p, recovery } = await login(
    "Daftar",
    email,
    pw,
    "Arif",
    "Manajemen",
    "",
  );
  assert.deepEqual(p.events, {});
  await save({ ...p, stars: ["test"] });
  await logout();
  assert.equal(await restore(), null);
  await assert.rejects(login("Masuk", email, "invalid"));
  await assert.rejects(login("Pulihkan", email, pw, "", "", "bad"));
  await login("Pulihkan", email, "changed-123", "", "", recovery);
  await assert.rejects(login("Pulihkan", email, pw, "", "", recovery));
  await assert.rejects(login("Masuk", email, pw));
  assert.deepEqual((await login("Masuk", email, "changed-123")).p.stars, [
    "test",
  ]);
  console.log(
    "PASS: local account, recovery rotation, saved words, Sela routing, lessons, unique media, cue fields",
  );
})();
