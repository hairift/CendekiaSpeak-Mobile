import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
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

const PARAMETER_URL = new URLSearchParams(window.location.search);
let temaAktif = PARAMETER_URL.get("tema") === "gelap" ? "gelap" : "terang";
const asalApi = (PARAMETER_URL.get("api") || window.location.origin).replace(/\/$/, "");

// Elemen DOM utama
const wadahKanvas = document.getElementById("wadah-kanvas");
const lapisMemuat = document.getElementById("lapis-memuat");
const teksMemuat = document.getElementById("teks-memuat");
const elemenAudio = document.getElementById("audio-sela");

// Status sesi 3D & WebRTC
let sedangBerbicara = false;
let terhubungWebrtc = false;
let koneksiRtc = null;
let saluranData = null;
let aliranMikrofon = null;
let pengaturLipsync = null;
let timerGestur = null;
let indeksGestur = 0;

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
let lampuSamping = null;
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

// Kirim pesan ke React Native WebView maupun iframe Expo Web
function kirimKeInduk(muatan) {
  const teksJson = JSON.stringify(muatan);
  try {
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === "function") {
      window.ReactNativeWebView.postMessage(teksJson);
    }
  } catch {
    // Abaikan jika bukan di WebView native
  }
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(teksJson, "*");
    }
  } catch {
    // Abaikan jika tidak berada dalam iframe
  }
}

function terapkanTema(temaBaru) {
  temaAktif = temaBaru === "gelap" ? "gelap" : "terang";
  const warnaLatar = temaAktif === "gelap" ? 0x18202c : 0xe3e8f0;
  document.documentElement.style.backgroundColor = temaAktif === "gelap" ? "#18202C" : "#E3E8F0";
  document.body.style.backgroundColor = temaAktif === "gelap" ? "#18202C" : "#E3E8F0";

  if (adegan) {
    adegan.background = new THREE.Color(warnaLatar);
  }
  if (lampuLangit && lampuUtama && lampuSamping) {
    // Pencahayaan studio hangat dan seimbang (tidak silau/overexposed)
    if (temaAktif === "gelap") {
      lampuLangit.color.setHex(0xdce6f5);
      lampuLangit.groundColor.setHex(0x1f2836);
      lampuLangit.intensity = 0.52;
      lampuUtama.intensity = 0.86;
      lampuSamping.intensity = 0.34;
    } else {
      lampuLangit.color.setHex(0xf4f2ed);
      lampuLangit.groundColor.setHex(0x525d6e);
      lampuLangit.intensity = 0.56;
      lampuUtama.intensity = 0.88;
      lampuSamping.intensity = 0.28;
    }
  }
  if (alasBayangan && alasBayangan.material) {
    alasBayangan.material.opacity = temaAktif === "gelap" ? 0.34 : 0.18;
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
    // Saat Sela menjawab, gerakkan animasi percakapan secara realtime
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
    // Saat tidak ditanya / diam, Sela berdiri tenang di pose Idle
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
  // Eksposur diturunkan agar kulit dan warna pakaian Sela tampak natural, tidak silau
  perender.toneMappingExposure = 0.86;
  wadahKanvas.appendChild(perender.domElement);

  lampuLangit = new THREE.HemisphereLight(0xf4f2ed, 0x525d6e, 0.56);
  lampuLangit.position.set(0, 4, 0);
  adegan.add(lampuLangit);

  lampuUtama = new THREE.DirectionalLight(0xfff5e6, 0.88);
  lampuUtama.position.set(1.9, 3.1, 2.5);
  adegan.add(lampuUtama);

  lampuSamping = new THREE.DirectionalLight(0xd2e2ff, 0.28);
  lampuSamping.position.set(-2.1, 2.2, -1.7);
  adegan.add(lampuSamping);

  const geometriAlas = new THREE.CircleGeometry(0.68, 36);
  const bahanAlas = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.18,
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
  const urlModel = `${asalApi}/media/model/ai-sela.glb`;
  pemuat.load(
    urlModel,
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
            objek.material.envMapIntensity = 0.65;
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

      // Awal masuk selalu tenang di posisi Idle (tidak bergerak berlebihan)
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
    (galat) => {
      if (teksMemuat) {
        teksMemuat.textContent = "Model 3D gagal dimuat. Periksa koneksi server Sela AI.";
      }
      kirimKeInduk({ tipe: "galat", pesan: String(galat?.message || galat) });
    }
  );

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

function jalankanLoopRender() {
  requestAnimationFrame(jalankanLoopRender);
  const dt = Math.min(jam.getDelta(), 0.08);
  const t = jam.elapsedTime;

  if (pengadukAnimasi) {
    pengadukAnimasi.update(dt);
  }

  // Hitung lip-sync realtime hanya ketika Sela berbicara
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
  } else if (sedangBerbicara) {
    // Cadangan gerak bibir halus bila audio diputar lewat Supertonic langsung
    const denyut = (Math.sin(t * 14) + 1) * 0.5;
    targetMorph.a = denyut * 0.45;
    targetMorph.o = (1 - denyut) * 0.28;
    energiAudio = 0.4;
  }

  energiSuaraHalus = THREE.MathUtils.lerp(energiSuaraHalus, energiAudio, Math.min(1, dt * 8));

  // Kedipan mata alami setiap 3-5 detik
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

  // Gerak kepala halus mengikuti kursor/sentuhan; saat diam tetap tenang, saat bicara lebih ekspresif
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
    // Nafas sangat halus agar tidak kaku namun tetap tenang saat diam
    grupModel.position.y = posisiDasarY + Math.sin(t * 1.35) * 0.004;
  }

  kontrolOrbit.update();
  perender.render(adegan, kamera);
}

// Koneksi WebRTC langsung ke backend Sela AI
async function mulaiSesiWebrtc(alamatMac) {
  if (terhubungWebrtc && koneksiRtc) return;
  kirimKeInduk({ tipe: "status_koneksi", status: "menghubungkan" });

  try {
    const responIce = await fetch(`${asalApi}/api/ice`);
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
        } catch {
          // Gunakan cadangan ritme bibir jika WebAudio dibatasi
        }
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
      } catch {
        // Abaikan paket bukan JSON
      }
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

    const responOffer = await fetch(`${asalApi}/api/offer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sdp: pc.localDescription.sdp,
        type: pc.localDescription.type,
        macAddress: alamatMac || "11:22:33:44:55:66",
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
    try {
      saluranData.close();
    } catch {}
    saluranData = null;
  }
  if (koneksiRtc) {
    try {
      koneksiRtc.close();
    } catch {}
    koneksiRtc = null;
  }
  if (aliranMikrofon) {
    for (const trek of aliranMikrofon.getTracks()) {
      trek.stop();
    }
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

// Dengarkan perintah dari aplikasi mobile React Native / Web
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
    }
  } catch {
    // Abaikan pesan yang tidak dikenal
  }
}

window.addEventListener("message", (event) => tanganiPesanInduk(event.data));
document.addEventListener("message", (event) => tanganiPesanInduk(event.data));

siapkanAdegan3D();
