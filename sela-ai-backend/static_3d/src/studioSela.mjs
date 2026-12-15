import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Lipsync } from "wawa-lipsync";

// Peta viseme wawa-lipsync ke morph target mulut model ai-sela.glb (a, i, u, e, o)
const PETA_VISEME_MORPH = {
  viseme_sil: {},
  viseme_aa: { a: 0.9 },
  viseme_I: { i: 0.84, e: 0.18 },
  viseme_U: { u: 0.88 },
  viseme_E: { e: 0.84, a: 0.14 },
  viseme_O: { o: 0.9 },
  viseme_PP: { u: 0.2 },
  viseme_FF: { i: 0.2, u: 0.24 },
  viseme_TH: { a: 0.26, e: 0.34 },
  viseme_DD: { a: 0.3, e: 0.26 },
  viseme_kk: { a: 0.34, o: 0.2 },
  viseme_CH: { e: 0.4, i: 0.26 },
  viseme_SS: { i: 0.42, e: 0.28 },
  viseme_nn: { a: 0.24, e: 0.2 },
  viseme_RR: { o: 0.4, u: 0.26 },
};

const POLA_GESTUR_BICARA = [
  { klip: "Talking", durasiMs: 4200 },
  { klip: "Nodding", durasiMs: 2100 },
  { klip: "Talking", durasiMs: 3900 },
  { klip: "Greeting", durasiMs: 2000 },
  { klip: "Talking", durasiMs: 4400 },
];

const CDN_MODEL_BAWAAN =
  "https://cdn.jsdelivr.net/gh/hairift/CendekiaSpeak-Mobile@main/aset-media/model/ai-sela.glb";

const PARAMETER_URL = new URLSearchParams(window.studioParams || window.location.search);
let temaAktif = PARAMETER_URL.get("tema") === "gelap" ? "gelap" : "terang";
const asalApi = (PARAMETER_URL.get("api") || "").replace(/\/$/, "");
const urlModelParam = PARAMETER_URL.get("model") || "";

const wadahKanvas = document.getElementById("wadah-kanvas");
const lapisMemuat = document.getElementById("lapis-memuat");
const teksMemuat = document.getElementById("teks-memuat");
const elemenAudio = document.getElementById("audio-sela");

// Status sesi 3D, WebRTC (preview web/server), dan Direct Cloud Opus (Android APK all-in-one)
let sedangBerbicara = false;
let terhubungWebrtc = false;
let koneksiRtc = null;
let saluranData = null;
let aliranMikrofon = null;
let pengaturLipsync = null;
let timerGestur = null;
let indeksGestur = 0;

// WebAudio & WebCodecs untuk mode Android All-in-One Direct Cloud Sela AI (tanpa laptop)
let konteksAudio = null;
let penganalisisAudio = null;
let bufferAnalisa = null;
let waktuJadwalAudio = 0;
let dekoderOpus = null;
let enkoderOpus = null;
let prosesorMik = null;
let sumberMik = null;
let timestampEnkoderUs = 0;
let aktifMikCloud = false;

// Objek Three.js
let adegan = null;
let kamera = null;
let perender = null;
let kontrolOrbit = null;
let pengadukAnimasi = null;
let petaAksi = {};
let namaAksiAktif = null;
let grupModel = null;
let daftarMeshMorph = [];
let kumpulanTulang = {};
let lampuLangit = null;
let lampuUtama = null;
let lampuIsiDepan = null;
let lampuRim = null;
let alasBayangan = null;
let posisiDasarY = 0;
let energiSuaraHalus = 0;
let waktuKedip = 0;
let jedaKedip = 3.4;

const jam = new THREE.Clock();
const targetPandangan = { x: 0, y: 0 };
const pandanganHalus = { x: 0, y: 0 };
const eulerSementara = new THREE.Euler();
const quatSementara = new THREE.Quaternion();

function kirimKeInduk(muatan) {
  const teksJson = JSON.stringify(muatan);
  try {
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === "function") {
      window.ReactNativeWebView.postMessage(teksJson);
    }
  } catch {}
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(teksJson, "*");
    }
  } catch {}
}

function terapkanTema(temaBaru) {
  temaAktif = temaBaru === "gelap" ? "gelap" : "terang";
  const warnaLatar = temaAktif === "gelap" ? 0x1e2736 : 0xe8edf4;
  document.documentElement.style.backgroundColor = temaAktif === "gelap" ? "#1E2736" : "#E8EDF4";
  document.body.style.backgroundColor = temaAktif === "gelap" ? "#1E2736" : "#E8EDF4";

  if (adegan) {
    adegan.background = new THREE.Color(warnaLatar);
    // Lingkungan PBR lembut agar wajah dan jas Sela cerah alami (tidak gelap dan tidak silau)
    adegan.environmentIntensity = temaAktif === "gelap" ? 0.55 : 0.58;
  }
  if (perender) {
    perender.toneMappingExposure = temaAktif === "gelap" ? 0.98 : 1.01;
  }
  if (lampuLangit && lampuUtama && lampuIsiDepan && lampuRim) {
    if (temaAktif === "gelap") {
      lampuLangit.color.setHex(0xf4f7fc);
      lampuLangit.groundColor.setHex(0x475569);
      lampuLangit.intensity = 0.72;
      lampuUtama.intensity = 1.30;
      lampuIsiDepan.intensity = 0.72;
      lampuRim.intensity = 0.45;
    } else {
      lampuLangit.color.setHex(0xffffff);
      lampuLangit.groundColor.setHex(0x8894a8);
      lampuLangit.intensity = 0.76;
      lampuUtama.intensity = 1.32;
      lampuIsiDepan.intensity = 0.62;
      lampuRim.intensity = 0.38;
    }
  }
  if (alasBayangan && alasBayangan.material) {
    alasBayangan.material.opacity = temaAktif === "gelap" ? 0.28 : 0.14;
  }
}

function pindahKlipAnimasi(namaTarget) {
  const kunciTersedia = Object.keys(petaAksi);
  if (kunciTersedia.length === 0) return;

  let klipTujuan = namaTarget;
  if (!petaAksi[klipTujuan]) {
    klipTujuan = petaAksi["Idle"] ? "Idle" : kunciTersedia[0];
  }
  const aksiBaru = petaAksi[klipTujuan];
  if (!aksiBaru) return;

  if (namaAksiAktif === klipTujuan) {
    if (!aksiBaru.isRunning()) aksiBaru.play();
    return;
  }

  aksiBaru.enabled = true;
  aksiBaru.setEffectiveTimeScale(klipTujuan === "Talking" ? 1.02 : 0.92);
  aksiBaru.setEffectiveWeight(1);
  aksiBaru.reset().play();

  if (namaAksiAktif && petaAksi[namaAksiAktif]) {
    petaAksi[namaAksiAktif].crossFadeTo(aksiBaru, 0.45, false);
  } else {
    aksiBaru.fadeIn(0.35);
  }
  namaAksiAktif = klipTujuan;
}

function aturStatusBicara(aktif) {
  sedangBerbicara = Boolean(aktif);
  if (timerGestur) {
    clearTimeout(timerGestur);
    timerGestur = null;
  }

  if (sedangBerbicara) {
    indeksGestur = 0;
    const putarBerikutnya = () => {
      if (!sedangBerbicara) return;
      const item = POLA_GESTUR_BICARA[indeksGestur % POLA_GESTUR_BICARA.length];
      pindahKlipAnimasi(item.klip);
      indeksGestur += 1;
      timerGestur = setTimeout(putarBerikutnya, item.durasiMs);
    };
    putarBerikutnya();
  } else {
    pindahKlipAnimasi("Idle");
  }

  kirimKeInduk({ tipe: "status_bicara", sedangBerbicara });
}

function terapkanRotasiTulang(tulang, pitchX, yawY, rollZ) {
  if (!tulang) return;
  eulerSementara.set(pitchX, yawY, rollZ, "YXZ");
  quatSementara.setFromEuler(eulerSementara);
  tulang.quaternion.multiply(quatSementara);
}

function tentukanDaftarUrlModel() {
  const daftar = [];
  if (urlModelParam) daftar.push(urlModelParam);
  if (asalApi) daftar.push(`${asalApi}/media/model/ai-sela.glb`);
  if (
    window.location.protocol.startsWith("http") &&
    window.location.hostname !== "localhost"
  ) {
    daftar.push(`${window.location.origin}/media/model/ai-sela.glb`);
  } else if (window.location.port === "51000") {
    daftar.push(`${window.location.origin}/media/model/ai-sela.glb`);
  }
  daftar.push(CDN_MODEL_BAWAAN);
  return [...new Set(daftar)];
}

function muatModelBerurutan(pemuat, daftarUrl, indeks) {
  if (indeks >= daftarUrl.length) {
    if (teksMemuat) {
      teksMemuat.textContent = "Model 3D Sela memerlukan koneksi internet saat pertama kali dimuat.";
    }
    kirimKeInduk({ tipe: "galat", pesan: "Gagal memuat model 3D Sela dari seluruh sumber." });
    return;
  }
  const url = daftarUrl[indeks];
  pemuat.load(
    url,
    (gltf) => {
      const model = gltf.scene;
      const kotak = new THREE.Box3().setFromObject(model);
      const ukuran = new THREE.Vector3();
      const pusat = new THREE.Vector3();
      kotak.getSize(ukuran);
      kotak.getCenter(pusat);

      const tinggiAsli = ukuran.y > 0.01 ? ukuran.y : 1.7;
      const skala = 2.0 / tinggiAsli;

      grupModel = new THREE.Group();
      model.scale.setScalar(skala);
      posisiDasarY = -kotak.min.y * skala;
      grupModel.position.set(-pusat.x * skala, posisiDasarY, -pusat.z * skala);
      grupModel.add(model);
      adegan.add(grupModel);

      daftarMeshMorph = [];
      kumpulanTulang = {};
      model.traverse((objek) => {
        if (objek.name === "head.x") kumpulanTulang.head = objek;
        else if (objek.name === "neck.x") kumpulanTulang.neck = objek;
        else if (objek.name === "spine_02.x") kumpulanTulang.spine = objek;
        else if (objek.name === "eyeball.l") kumpulanTulang.eyeL = objek;
        else if (objek.name === "eyeball.r") kumpulanTulang.eyeR = objek;

        if (objek.isMesh) {
          if (objek.material && objek.material.envMapIntensity !== undefined) {
            objek.material.envMapIntensity = 0.85;
          }
          if (objek.morphTargetDictionary && objek.morphTargetInfluences) {
            daftarMeshMorph.push(objek);
          }
        }
      });

      pengadukAnimasi = new THREE.AnimationMixer(model);
      petaAksi = {};
      for (const klip of gltf.animations || []) {
        const aksi = pengadukAnimasi.clipAction(klip);
        aksi.setLoop(THREE.LoopRepeat, Infinity);
        aksi.clampWhenFinished = false;
        petaAksi[klip.name] = aksi;
      }

      pindahKlipAnimasi("Idle");
      if (lapisMemuat) lapisMemuat.style.display = "none";
      kirimKeInduk({ tipe: "model_siap", jumlahAnimasi: Object.keys(petaAksi).length });
    },
    (progres) => {
      if (teksMemuat && progres.total > 0) {
        const persen = Math.min(99, Math.round((progres.loaded / progres.total) * 100));
        teksMemuat.textContent = `Memuat Avatar Sela (${persen}%)...`;
      }
    },
    () => {
      muatModelBerurutan(pemuat, daftarUrl, indeks + 1);
    }
  );
}

function siapkanAdegan3D() {
  adegan = new THREE.Scene();
  const lebar = wadahKanvas.clientWidth || window.innerWidth || 390;
  const tinggi = wadahKanvas.clientHeight || window.innerHeight || 420;

  kamera = new THREE.PerspectiveCamera(34, lebar / tinggi, 0.1, 30);
  kamera.position.set(0, 1.54, 2.02);

  perender = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  perender.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  perender.setSize(lebar, tinggi);
  perender.outputColorSpace = THREE.SRGBColorSpace;
  perender.toneMapping = THREE.ACESFilmicToneMapping;
  perender.toneMappingExposure = 1.01;
  wadahKanvas.appendChild(perender.domElement);

  // RoomEnvironment prosedural (100% luring) agar kulit, mata, dan jas Sela tampak cerah alami
  const pembuatPmrem = new THREE.PMREMGenerator(perender);
  adegan.environment = pembuatPmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  adegan.environmentIntensity = 0.68;
  pembuatPmrem.dispose();

  lampuLangit = new THREE.HemisphereLight(0xffffff, 0x8894a8, 0.96);
  lampuLangit.position.set(0, 4, 0);
  adegan.add(lampuLangit);

  // Cahaya utama hangat dari depan-kanan menerangi wajah dengan lembut
  lampuUtama = new THREE.DirectionalLight(0xfffaf2, 1.48);
  lampuUtama.position.set(1.5, 2.8, 3.2);
  adegan.add(lampuUtama);

  // Cahaya pengisi depan-kiri agar tidak ada bayangan gelap keras pada wajah
  lampuIsiDepan = new THREE.DirectionalLight(0xeef4ff, 0.8);
  lampuIsiDepan.position.set(-1.8, 2.1, 2.6);
  adegan.add(lampuIsiDepan);

  // Cahaya tepi halus dari belakang untuk memisahkan rambut dari latar
  lampuRim = new THREE.DirectionalLight(0xdbeafe, 0.38);
  lampuRim.position.set(0, 2.6, -2.2);
  adegan.add(lampuRim);

  const geometriAlas = new THREE.CircleGeometry(0.68, 36);
  const bahanAlas = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.14,
  });
  alasBayangan = new THREE.Mesh(geometriAlas, bahanAlas);
  alasBayangan.rotation.x = -Math.PI / 2;
  alasBayangan.position.y = 0.004;
  adegan.add(alasBayangan);

  kontrolOrbit = new OrbitControls(kamera, perender.domElement);
  kontrolOrbit.target.set(0, 1.46, 0);
  kontrolOrbit.enablePan = false;
  kontrolOrbit.minDistance = 1.6;
  kontrolOrbit.maxDistance = 2.75;
  kontrolOrbit.minPolarAngle = Math.PI / 2.5;
  kontrolOrbit.maxPolarAngle = Math.PI / 1.9;
  kontrolOrbit.update();

  terapkanTema(temaAktif);

  const pemuat = new GLTFLoader();
  muatModelBerurutan(pemuat, tentukanDaftarUrlModel(), 0);

  window.addEventListener("resize", tanganiUbahUkuran);
  window.addEventListener("pointermove", (e) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    targetPandangan.x = THREE.MathUtils.clamp((e.clientX / w) * 2 - 1, -1, 1);
    targetPandangan.y = THREE.MathUtils.clamp(-((e.clientY / h) * 2 - 1), -1, 1);
  });

  jalankanLoopRender();
}

function tanganiUbahUkuran() {
  if (!kamera || !perender || !wadahKanvas) return;
  const lebar = wadahKanvas.clientWidth || window.innerWidth || 390;
  const tinggi = wadahKanvas.clientHeight || window.innerHeight || 420;
  kamera.aspect = lebar / tinggi;
  kamera.updateProjectionMatrix();
  perender.setSize(lebar, tinggi);
}

// --- Jembatan Audio Opus Langsung untuk Android All-in-One (WebCodecs) ---

function pastikanKonteksAudio() {
  if (!konteksAudio) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    konteksAudio = new AudioCtx({ sampleRate: 24000 });
    penganalisisAudio = konteksAudio.createAnalyser();
    penganalisisAudio.fftSize = 256;
    penganalisisAudio.connect(konteksAudio.destination);
    bufferAnalisa = new Uint8Array(penganalisisAudio.frequencyBinCount);
    waktuJadwalAudio = konteksAudio.currentTime;
  }
  if (konteksAudio.state === "suspended") {
    konteksAudio.resume().catch(() => {});
  }
}

function b64KeUint8(b64) {
  const biner = atob(b64);
  const hasil = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i += 1) {
    hasil[i] = biner.charCodeAt(i);
  }
  return hasil;
}

function uint8KeB64(bytes) {
  let biner = "";
  for (let i = 0; i < bytes.length; i += 1) {
    biner += String.fromCharCode(bytes[i]);
  }
  return btoa(biner);
}

function putarPaketOpusCloud(dataB64, sampleRate = 24000) {
  if (typeof AudioDecoder === "undefined" || typeof EncodedAudioChunk === "undefined") {
    return;
  }
  pastikanKonteksAudio();
  if (!dekoderOpus || dekoderOpus.state === "closed") {
    dekoderOpus = new AudioDecoder({
      output: (audioData) => {
        try {
          const jmlFrame = audioData.numberOfFrames;
          const sr = audioData.sampleRate || sampleRate;
          const buf = konteksAudio.createBuffer(1, jmlFrame, sr);
          const kanal = buf.getChannelData(0);
          audioData.copyTo(kanal, { planeIndex: 0, format: "f32" });
          const sumber = konteksAudio.createBufferSource();
          sumber.buffer = buf;
          sumber.connect(penganalisisAudio);
          const sekarang = konteksAudio.currentTime;
          if (waktuJadwalAudio < sekarang) {
            waktuJadwalAudio = sekarang + 0.03;
          }
          sumber.start(waktuJadwalAudio);
          waktuJadwalAudio += buf.duration;
        } catch {} finally {
          audioData.close();
        }
      },
      error: () => {},
    });
    dekoderOpus.configure({ codec: "opus", sampleRate, numberOfChannels: 1 });
  }
  try {
    const bytes = b64KeUint8(dataB64);
    const potongan = new EncodedAudioChunk({
      type: "key",
      timestamp: Math.round(performance.now() * 1000),
      data: bytes,
    });
    dekoderOpus.decode(potongan);
  } catch {}
}

async function mulaiMikrofonCloudOpus() {
  if (aktifMikCloud) return;
  if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") {
    kirimKeInduk({ tipe: "info_mik_cloud", tersedia: false });
    return;
  }
  try {
    pastikanKonteksAudio();
    aliranMikrofon = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctxMik = new AudioCtx({ sampleRate: 16000 });
    sumberMik = ctxMik.createMediaStreamSource(aliranMikrofon);
    prosesorMik = ctxMik.createScriptProcessor(1024, 1, 1);

    enkoderOpus = new AudioEncoder({
      output: (chunk) => {
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        kirimKeInduk({ tipe: "opus_mik", data: uint8KeB64(bytes) });
      },
      error: () => {},
    });
    enkoderOpus.configure({
      codec: "opus",
      sampleRate: 16000,
      numberOfChannels: 1,
      bitrate: 24000,
      opus: { frameDuration: 60000 },
    });

    let penyanggaPcm = new Float32Array(0);
    const ukuranFrame60ms = 960; // 16000 Hz * 0.06 detik
    timestampEnkoderUs = 0;

    prosesorMik.onaudioprocess = (ev) => {
      if (!aktifMikCloud || !enkoderOpus || enkoderOpus.state !== "configured") return;
      // Redam mikrofon sementara saat Sela berbicara agar tidak terjadi gema umpan balik
      if (sedangBerbicara) return;
      const masuk = ev.inputBuffer.getChannelData(0);
      const gabung = new Float32Array(penyanggaPcm.length + masuk.length);
      gabung.set(penyanggaPcm);
      gabung.set(masuk, penyanggaPcm.length);
      penyanggaPcm = gabung;

      while (penyanggaPcm.length >= ukuranFrame60ms) {
        const potongan = penyanggaPcm.slice(0, ukuranFrame60ms);
        penyanggaPcm = penyanggaPcm.slice(ukuranFrame60ms);
        const ad = new AudioData({
          format: "f32",
          sampleRate: 16000,
          numberOfFrames: ukuranFrame60ms,
          numberOfChannels: 1,
          timestamp: timestampEnkoderUs,
          data: potongan,
        });
        timestampEnkoderUs += 60000;
        enkoderOpus.encode(ad);
        ad.close();
      }
    };

    sumberMik.connect(prosesorMik);
    prosesorMik.connect(ctxMik.destination);
    aktifMikCloud = true;
    kirimKeInduk({ tipe: "info_mik_cloud", tersedia: true });
  } catch (galat) {
    kirimKeInduk({
      tipe: "galat",
      pesan: galat?.message || "Izin mikrofon belum diberikan pada perangkat.",
    });
  }
}

function hentikanMikrofonCloudOpus() {
  aktifMikCloud = false;
  if (prosesorMik) {
    try { prosesorMik.disconnect(); } catch {}
    prosesorMik = null;
  }
  if (sumberMik) {
    try { sumberMik.disconnect(); } catch {}
    sumberMik = null;
  }
  if (enkoderOpus) {
    try { enkoderOpus.close(); } catch {}
    enkoderOpus = null;
  }
  if (aliranMikrofon) {
    for (const t of aliranMikrofon.getTracks()) t.stop();
    aliranMikrofon = null;
  }
  aturStatusBicara(false);
}

function jalankanLoopRender() {
  requestAnimationFrame(jalankanLoopRender);
  const dt = Math.min(jam.getDelta(), 0.08);
  const t = jam.elapsedTime;

  if (pengadukAnimasi) {
    pengadukAnimasi.update(dt);
  }

  const targetMorph = { a: 0, i: 0, u: 0, e: 0, o: 0 };
  let energiAudio = 0;

  if (sedangBerbicara && pengaturLipsync) {
    pengaturLipsync.processAudio();
    const visemeAktif = pengaturLipsync.viseme || "viseme_sil";
    const skema = PETA_VISEME_MORPH[visemeAktif] || {};
    const volMentah = pengaturLipsync.features?.volume ?? 0.35;
    energiAudio = THREE.MathUtils.clamp(volMentah * 1.5, 0, 1);
    const skalaVol = Math.min(1, Math.max(0.28, volMentah * 1.4));
    for (const huruf of ["a", "i", "u", "e", "o"]) {
      targetMorph[huruf] = (skema[huruf] || 0) * skalaVol;
    }
  } else if (sedangBerbicara && penganalisisAudio && bufferAnalisa) {
    // Analisis spektrum realtime dari stream Opus Cloud Sela AI untuk lip-sync A-I-U-E-O
    penganalisisAudio.getByteFrequencyData(bufferAnalisa);
    let rendah = 0;
    let tengah = 0;
    let tinggiF = 0;
    for (let i = 1; i < 12; i += 1) rendah += bufferAnalisa[i];
    for (let i = 12; i < 36; i += 1) tengah += bufferAnalisa[i];
    for (let i = 36; i < 72; i += 1) tinggiF += bufferAnalisa[i];
    rendah /= 11 * 255;
    tengah /= 24 * 255;
    tinggiF /= 36 * 255;
    energiAudio = THREE.MathUtils.clamp((rendah + tengah) * 1.6, 0, 1);
    if (energiAudio > 0.06) {
      targetMorph.a = THREE.MathUtils.clamp(tengah * 1.8, 0, 0.9);
      targetMorph.o = THREE.MathUtils.clamp(rendah * 1.4, 0, 0.78);
      targetMorph.e = THREE.MathUtils.clamp(tinggiF * 1.6, 0, 0.72);
      targetMorph.i = THREE.MathUtils.clamp(tinggiF * 1.1, 0, 0.55);
      targetMorph.u = THREE.MathUtils.clamp(rendah * 0.9, 0, 0.5);
    } else {
      const denyut = (Math.sin(t * 13) + 1) * 0.5;
      targetMorph.a = denyut * 0.42;
      targetMorph.o = (1 - denyut) * 0.25;
      energiAudio = 0.35;
    }
  } else if (sedangBerbicara) {
    const denyut = (Math.sin(t * 14) + 1) * 0.5;
    targetMorph.a = denyut * 0.48;
    targetMorph.e = Math.abs(Math.cos(t * 9)) * 0.32;
    targetMorph.o = (1 - denyut) * 0.3;
    energiAudio = 0.42;
  }

  energiSuaraHalus = THREE.MathUtils.lerp(energiSuaraHalus, energiAudio, Math.min(1, dt * 8));

  waktuKedip += dt;
  let nilaiKedip = 0;
  if (waktuKedip >= jedaKedip) {
    const progresKedip = (waktuKedip - jedaKedip) / 0.16;
    if (progresKedip <= 1) {
      nilaiKedip = Math.sin(progresKedip * Math.PI);
    } else {
      waktuKedip = 0;
      jedaKedip = 3.0 + (Math.sin(t * 1.6) + 1) * 0.9;
    }
  }

  const lajuLerp = Math.min(1, dt * 15);
  for (const mesh of daftarMeshMorph) {
    const kamus = mesh.morphTargetDictionary;
    const pengaruh = mesh.morphTargetInfluences;
    if (!kamus || !pengaruh) continue;
    for (const huruf of ["a", "i", "u", "e", "o"]) {
      const idx = kamus[huruf];
      if (idx !== undefined) {
        pengaruh[idx] = THREE.MathUtils.lerp(pengaruh[idx], targetMorph[huruf], lajuLerp);
      }
    }
    const idxKedip = kamus["blink_all"];
    if (idxKedip !== undefined) {
      pengaruh[idxKedip] = THREE.MathUtils.lerp(pengaruh[idxKedip], nilaiKedip, Math.min(1, dt * 24));
    }
  }

  pandanganHalus.x = THREE.MathUtils.lerp(pandanganHalus.x, targetPandangan.x, Math.min(1, dt * 4));
  pandanganHalus.y = THREE.MathUtils.lerp(pandanganHalus.y, targetPandangan.y, Math.min(1, dt * 4));
  const fx = pandanganHalus.x;
  const fy = pandanganHalus.y;

  const angguk = sedangBerbicara ? Math.sin(t * 4.8) * 0.042 * (0.4 + energiSuaraHalus) : 0;
  const geleng = sedangBerbicara ? Math.sin(t * 2.0) * 0.048 * (0.4 + energiSuaraHalus) : 0;
  const miring = sedangBerbicara ? Math.cos(t * 1.7) * 0.028 : 0;

  terapkanRotasiTulang(kumpulanTulang.spine, -fy * 0.03 + angguk * 0.25, fx * 0.06 + geleng * 0.3, miring * 0.25);
  terapkanRotasiTulang(kumpulanTulang.neck, -fy * 0.07 + angguk * 0.42, fx * 0.1 + geleng * 0.4, miring * 0.35);
  terapkanRotasiTulang(kumpulanTulang.head, -fy * 0.16 + angguk, fx * 0.22 + geleng, miring);
  terapkanRotasiTulang(kumpulanTulang.eyeL, -fy * 0.05, fx * 0.08, 0);
  terapkanRotasiTulang(kumpulanTulang.eyeR, -fy * 0.05, fx * 0.08, 0);

  if (grupModel) {
    grupModel.position.y = posisiDasarY + Math.sin(t * 1.35) * 0.004;
  }

  kontrolOrbit.update();
  perender.render(adegan, kamera);
}

// Koneksi WebRTC (digunakan saat pratinjau Web atau saat server Sela AI lokal/cloud aktif)
async function mulaiSesiWebrtc(alamatMac) {
  if (terhubungWebrtc && koneksiRtc) return;
  const baseApi = asalApi || window.location.origin;
  kirimKeInduk({ tipe: "status_koneksi", status: "menghubungkan" });

  try {
    const responIce = await fetch(`${baseApi}/api/ice`);
    const konfigurasiIce = await responIce.json();
    const pc = new RTCPeerConnection(konfigurasiIce);
    koneksiRtc = pc;

    aliranMikrofon = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    for (const trek of aliranMikrofon.getTracks()) {
      pc.addTrack(trek, aliranMikrofon);
    }

    pc.ontrack = (peristiwa) => {
      if (peristiwa.track.kind === "audio" && elemenAudio) {
        const aliran = peristiwa.streams[0] || new MediaStream([peristiwa.track]);
        elemenAudio.srcObject = aliran;
        elemenAudio.play().catch(() => {});
        try {
          if (!pengaturLipsync) {
            pengaturLipsync = new Lipsync();
          }
          pengaturLipsync.connectAudio(elemenAudio);
        } catch {}
      }
    };

    const saluran = pc.createDataChannel("chat");
    saluranData = saluran;
    saluran.onopen = () => {
      terhubungWebrtc = true;
      kirimKeInduk({ tipe: "status_koneksi", status: "terhubung" });
    };
    saluran.onclose = () => {
      terhubungWebrtc = false;
      aturStatusBicara(false);
      kirimKeInduk({ tipe: "status_koneksi", status: "terputus" });
    };
    saluran.onmessage = (e) => {
      try {
        const pesan = JSON.parse(e.data);
        if (pesan.type === "stt" && pesan.text) {
          kirimKeInduk({ tipe: "transkrip_pengguna", teks: pesan.text });
        } else if (pesan.type === "tts") {
          if (pesan.state === "sentence_start" || pesan.state === "start") {
            aturStatusBicara(true);
            if (pesan.text) {
              kirimKeInduk({ tipe: "transkrip_sela", teks: pesan.text });
            }
          } else if (pesan.state === "stop") {
            aturStatusBicara(false);
          }
        }
      } catch {}
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed" || pc.connectionState === "disconnected") {
        hentikanSesiWebrtc();
      }
    };

    const penawaran = await pc.createOffer();
    await pc.setLocalDescription(penawaran);

    await new Promise((selesai) => {
      if (pc.iceGatheringState === "complete") {
        selesai();
        return;
      }
      const batas = setTimeout(selesai, 1400);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(batas);
          selesai();
        }
      };
    });

    const responOffer = await fetch(`${baseApi}/api/offer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sdp: pc.localDescription.sdp,
        type: pc.localDescription.type,
        macAddress: alamatMac || "00:00:00:00:00:dd",
      }),
    });

    if (!responOffer.ok) {
      throw new Error("Server Sela AI menolak koneksi WebRTC.");
    }
    const jawaban = await responOffer.json();
    if (pc.signalingState !== "closed") {
      await pc.setRemoteDescription(new RTCSessionDescription(jawaban));
    }
  } catch (galat) {
    hentikanSesiWebrtc();
    kirimKeInduk({
      tipe: "galat",
      pesan: galat?.message || "Gagal menyambungkan mikrofon ke Sela AI.",
    });
  }
}

function hentikanSesiWebrtc() {
  terhubungWebrtc = false;
  aturStatusBicara(false);
  if (saluranData) {
    try { saluranData.close(); } catch {}
    saluranData = null;
  }
  if (koneksiRtc) {
    try { koneksiRtc.close(); } catch {}
    koneksiRtc = null;
  }
  if (aliranMikrofon) {
    for (const trek of aliranMikrofon.getTracks()) trek.stop();
    aliranMikrofon = null;
  }
  kirimKeInduk({ tipe: "status_koneksi", status: "terputus" });
}

function kirimTeksKeSela(teks) {
  const bersih = String(teks || "").trim();
  if (!bersih) return;
  if (saluranData && saluranData.readyState === "open") {
    saluranData.send(JSON.stringify({ type: "wake", text: bersih }));
    kirimKeInduk({ tipe: "transkrip_pengguna", teks: bersih });
  } else {
    kirimKeInduk({
      tipe: "galat",
      pesan: "Ketuk Mulai Bicara terlebih dahulu agar Sela AI terhubung.",
    });
  }
}

function tanganiPesanInduk(mentah) {
  try {
    const data = typeof mentah === "string" ? JSON.parse(mentah) : mentah;
    if (!data || !data.perintah) return;
    if (data.perintah === "atur_tema") {
      terapkanTema(data.tema);
    } else if (data.perintah === "mulai_bicara") {
      mulaiSesiWebrtc(data.macAddress);
    } else if (data.perintah === "hentikan_bicara") {
      hentikanSesiWebrtc();
    } else if (data.perintah === "kirim_teks") {
      kirimTeksKeSela(data.teks);
    } else if (data.perintah === "mulai_mik_cloud") {
      mulaiMikrofonCloudOpus();
    } else if (data.perintah === "hentikan_mik_cloud") {
      hentikanMikrofonCloudOpus();
    } else if (data.perintah === "putar_opus_cloud") {
      putarPaketOpusCloud(data.data, data.sampleRate || 24000);
    } else if (data.perintah === "set_bicara") {
      aturStatusBicara(Boolean(data.aktif));
    }
  } catch {}
}

window.addEventListener("message", (event) => {if(event.target===window && (!event.source || event.source===window.parent)) tanganiPesanInduk(event.data)});
document.addEventListener("message", (event) => tanganiPesanInduk(event.data));

siapkanAdegan3D();
