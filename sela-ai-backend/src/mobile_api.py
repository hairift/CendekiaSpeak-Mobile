import base64
import datetime
import gzip
import hashlib
import hmac
import json
import logging
import os
import secrets
import sqlite3
from pathlib import Path
from typing import Any

import aiohttp
from aiohttp import web

logger = logging.getLogger(__name__)

DIREKTORI_BACKEND = Path(__file__).resolve().parent.parent
DIREKTORI_PROYEK = DIREKTORI_BACKEND.parent
DIREKTORI_DATA_STATIS = DIREKTORI_BACKEND / "data_statis"
DIREKTORI_STATIC_3D = DIREKTORI_BACKEND / "static_3d"
DIREKTORI_MEDIA = DIREKTORI_PROYEK / "aset-media"
BERKAS_LEKSIKON_GZ = DIREKTORI_PROYEK / "data-lexicon" / "english-600k.txt.gz"
DIREKTORI_DB = DIREKTORI_BACKEND / "data"
BERKAS_DB = DIREKTORI_DB / "cendekiaspeak_mobile.db"

KUNCI_TOKEN = os.environ.get("SELA_TOKEN_SECRET", "cendekiaspeak-ucic-mobile-token-2026").encode("utf-8")

# Cache data statis di memori agar respon API mobile super cepat
_cache_leksikon_semua: list[str] = []
_cache_leksikon_per_huruf: dict[str, list[str]] = {}
_cache_leksikon_set: set[str] = set()
_cache_kamus_id: dict[str, Any] = {}
_cache_kurikulum: dict[str, Any] | None = None
_cache_video: list[dict[str, Any]] | None = None
_cache_toefl: dict[str, Any] | None = None


def buka_koneksi_db() -> sqlite3.Connection:
    DIREKTORI_DB.mkdir(parents=True, exist_ok=True)
    koneksi = sqlite3.connect(str(BERKAS_DB))
    koneksi.row_factory = sqlite3.Row
    koneksi.execute("PRAGMA foreign_keys = ON;")
    return koneksi


def inisialisasi_basis_data() -> None:
    """Membuat tabel SQLite untuk akun, progres unit, hasil TOEFL, kartu kosakata, dan aktivitas."""
    with buka_koneksi_db() as kon:
        kon.executescript(
            """
            CREATE TABLE IF NOT EXISTS pengguna (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nama TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                kata_sandi_hash TEXT NOT NULL,
                garam TEXT NOT NULL,
                program_studi TEXT NOT NULL DEFAULT 'Lintas Fakultas',
                level_bahasa TEXT NOT NULL DEFAULT 'menengah',
                target_menit INTEGER NOT NULL DEFAULT 20,
                suara_tts TEXT NOT NULL DEFAULT 'F1',
                dibuat_pada TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS progres_unit (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pengguna_id INTEGER NOT NULL,
                slug_unit TEXT NOT NULL,
                selesai INTEGER NOT NULL DEFAULT 1,
                skor_kuis INTEGER NOT NULL DEFAULT 0,
                diperbarui_pada TEXT NOT NULL,
                UNIQUE(pengguna_id, slug_unit),
                FOREIGN KEY (pengguna_id) REFERENCES pengguna(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS hasil_toefl (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pengguna_id INTEGER NOT NULL,
                mode TEXT NOT NULL,
                benar_listening INTEGER NOT NULL DEFAULT 0,
                benar_structure INTEGER NOT NULL DEFAULT 0,
                benar_reading INTEGER NOT NULL DEFAULT 0,
                total_soal INTEGER NOT NULL DEFAULT 140,
                skor_skala INTEGER NOT NULL DEFAULT 310,
                level_cefr TEXT NOT NULL DEFAULT 'A2',
                durasi_detik INTEGER NOT NULL DEFAULT 0,
                dibuat_pada TEXT NOT NULL,
                FOREIGN KEY (pengguna_id) REFERENCES pengguna(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS kartu_kosakata (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pengguna_id INTEGER NOT NULL,
                kata TEXT NOT NULL,
                arti_id TEXT NOT NULL DEFAULT '',
                contoh TEXT NOT NULL DEFAULT '',
                status_hafal TEXT NOT NULL DEFAULT 'dipelajari',
                dibuat_pada TEXT NOT NULL,
                UNIQUE(pengguna_id, kata),
                FOREIGN KEY (pengguna_id) REFERENCES pengguna(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS aktivitas_harian (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pengguna_id INTEGER NOT NULL,
                tanggal TEXT NOT NULL,
                menit_belajar INTEGER NOT NULL DEFAULT 5,
                sesi_selesai INTEGER NOT NULL DEFAULT 1,
                UNIQUE(pengguna_id, tanggal),
                FOREIGN KEY (pengguna_id) REFERENCES pengguna(id) ON DELETE CASCADE
            );
            """
        )
    logger.info("Basis data SQLite CendekiaSpeak Mobile siap di %s", BERKAS_DB)


def hash_kata_sandi(kata_sandi: str, garam_hex: str | None = None) -> tuple[str, str]:
    garam = bytes.fromhex(garam_hex) if garam_hex else secrets.token_bytes(16)
    kunci = hashlib.pbkdf2_hmac("sha256", kata_sandi.encode("utf-8"), garam, 120_000)
    return kunci.hex(), garam.hex()


def buat_token_sesi(pengguna_id: int, email: str) -> str:
    muatan = json.dumps({"uid": pengguna_id, "email": email}, separators=(",", ":")).encode("utf-8")
    muatan_b64 = base64.urlsafe_b64encode(muatan).decode("ascii").rstrip("=")
    tanda = hmac.new(KUNCI_TOKEN, muatan_b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{muatan_b64}.{tanda}"


def verifikasi_token_sesi(token: str) -> dict[str, Any] | None:
    if not token or "." not in token:
        return None
    muatan_b64, tanda = token.rsplit(".", 1)
    tanda_benar = hmac.new(KUNCI_TOKEN, muatan_b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(tanda, tanda_benar):
        return None
    try:
        pad = "=" * (-len(muatan_b64) % 4)
        data = json.loads(base64.urlsafe_b64decode(muatan_b64 + pad).decode("utf-8"))
        if isinstance(data, dict) and isinstance(data.get("uid"), int):
            return data
    except Exception:
        return None
    return None


def ambil_pengguna_dari_request(request: web.Request) -> sqlite3.Row | None:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    muatan = verifikasi_token_sesi(header[7:].strip())
    if not muatan:
        return None
    with buka_koneksi_db() as kon:
        baris = kon.execute("SELECT * FROM pengguna WHERE id = ?", (muatan["uid"],)).fetchone()
    return baris


def catat_aktivitas_hari_ini(kon: sqlite3.Connection, pengguna_id: int, tambah_menit: int = 5) -> None:
    hari_ini = datetime.date.today().isoformat()
    kon.execute(
        """
        INSERT INTO aktivitas_harian (pengguna_id, tanggal, menit_belajar, sesi_selesai)
        VALUES (?, ?, ?, 1)
        ON CONFLICT(pengguna_id, tanggal)
        DO UPDATE SET
            menit_belajar = menit_belajar + excluded.menit_belajar,
            sesi_selesai = sesi_selesai + 1
        """,
        (pengguna_id, hari_ini, max(1, tambah_menit)),
    )


def hitung_ringkasan_pengguna(kon: sqlite3.Connection, pengguna: sqlite3.Row) -> dict[str, Any]:
    uid = pengguna["id"]
    jml_unit = kon.execute(
        "SELECT COUNT(*) FROM progres_unit WHERE pengguna_id = ? AND selesai = 1", (uid,)
    ).fetchone()[0]
    jml_kartu = kon.execute(
        "SELECT COUNT(*) FROM kartu_kosakata WHERE pengguna_id = ?", (uid,)
    ).fetchone()[0]
    baris_toefl = kon.execute(
        "SELECT COUNT(*) AS jml, MAX(skor_skala) AS tertinggi, AVG(skor_skala) AS rata FROM hasil_toefl WHERE pengguna_id = ?",
        (uid,),
    ).fetchone()
    tanggal_aktif = [
        r["tanggal"]
        for r in kon.execute(
            "SELECT tanggal FROM aktivitas_harian WHERE pengguna_id = ? ORDER BY tanggal DESC LIMIT 60",
            (uid,),
        ).fetchall()
    ]
    menit_hari_ini_row = kon.execute(
        "SELECT menit_belajar FROM aktivitas_harian WHERE pengguna_id = ? AND tanggal = ?",
        (uid, datetime.date.today().isoformat()),
    ).fetchone()

    # Hitung beruntun harian (streak)
    beruntun = 0
    hari_cek = datetime.date.today()
    set_tanggal = set(tanggal_aktif)
    while hari_cek.isoformat() in set_tanggal:
        beruntun += 1
        hari_cek -= datetime.timedelta(days=1)

    return {
        "id": pengguna["id"],
        "nama": pengguna["nama"],
        "email": pengguna["email"],
        "programStudi": pengguna["program_studi"],
        "universitas": "Universitas Catur Insan Cendekia",
        "levelBahasa": pengguna["level_bahasa"],
        "targetMenit": pengguna["target_menit"],
        "suaraTts": pengguna["suara_tts"],
        "dibuatPada": pengguna["dibuat_pada"],
        "statistik": {
            "unitSelesai": jml_unit,
            "totalUnit": 51,
            "kartuKosakata": jml_kartu,
            "sesiToefl": baris_toefl["jml"] or 0,
            "skorToeflTertinggi": baris_toefl["tertinggi"] or 0,
            "skorToeflRata": round(baris_toefl["rata"] or 0),
            "beruntunHari": beruntun,
            "menitHariIni": menit_hari_ini_row["menit_belajar"] if menit_hari_ini_row else 0,
        },
    }


def muat_leksikon_jika_perlu() -> None:
    global _cache_leksikon_semua, _cache_leksikon_per_huruf, _cache_leksikon_set, _cache_kamus_id
    if not _cache_kamus_id:
        jalur_id = DIREKTORI_DATA_STATIS / "kamus_luring_id.json"
        if jalur_id.exists():
            try:
                _cache_kamus_id = json.loads(jalur_id.read_text(encoding="utf-8"))
            except Exception as exc:
                logger.warning("Gagal membaca kamus_luring_id.json: %s", exc)

    if _cache_leksikon_semua:
        return

    daftar: list[str] = []
    per_huruf: dict[str, list[str]] = {chr(c): [] for c in range(ord("a"), ord("z") + 1)}
    if BERKAS_LEKSIKON_GZ.exists():
        with gzip.open(BERKAS_LEKSIKON_GZ, "rt", encoding="utf-8") as berkas:
            for baris in berkas:
                kata = baris.strip()
                if not kata:
                    continue
                daftar.append(kata)
                awal = kata[0].lower()
                if awal in per_huruf:
                    per_huruf[awal].append(kata)
    else:
        daftar = sorted(_cache_kamus_id.keys())
        for kata in daftar:
            awal = kata[0].lower()
            if awal in per_huruf:
                per_huruf[awal].append(kata)

    _cache_leksikon_semua = daftar
    _cache_leksikon_per_huruf = per_huruf
    _cache_leksikon_set = {k.lower() for k in daftar}
    logger.info("Leksikon Inggris dimuat: %d entri kata", len(_cache_leksikon_semua))


def muat_kurikulum() -> dict[str, Any]:
    global _cache_kurikulum
    if _cache_kurikulum is None:
        jalur = DIREKTORI_DATA_STATIS / "kurikulum_51.json"
        _cache_kurikulum = json.loads(jalur.read_text(encoding="utf-8")) if jalur.exists() else {"ringkasanSemester": [], "unit": []}
    return _cache_kurikulum


def muat_katalog_video() -> list[dict[str, Any]]:
    global _cache_video
    if _cache_video is None:
        jalur = DIREKTORI_DATA_STATIS / "katalog_video_240.json"
        if jalur.exists():
            _cache_video = json.loads(jalur.read_text(encoding="utf-8"))
        else:
            jalur_lokal = DIREKTORI_DATA_STATIS / "klip_lokal_22.json"
            _cache_video = json.loads(jalur_lokal.read_text(encoding="utf-8")) if jalur_lokal.exists() else []
    return _cache_video


def muat_bank_toefl() -> dict[str, Any]:
    global _cache_toefl
    if _cache_toefl is None:
        jalur = DIREKTORI_DATA_STATIS / "bank_toefl_140.json"
        _cache_toefl = json.loads(jalur.read_text(encoding="utf-8")) if jalur.exists() else {"ringkasan": {}, "soal": []}
    return _cache_toefl


# --- Endpoint Autentikasi ---

async def api_daftar(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"pesan": "Format permintaan tidak valid."}, status=400)

    nama = str(body.get("nama") or "").strip()
    email = str(body.get("email") or "").strip().lower()
    kata_sandi = str(body.get("kataSandi") or "")
    program_studi = str(body.get("programStudi") or "Lintas Fakultas").strip() or "Lintas Fakultas"
    level_bahasa = str(body.get("levelBahasa") or "menengah").strip().lower()
    if level_bahasa not in ("pemula", "menengah", "lanjutan"):
        level_bahasa = "menengah"

    if len(nama) < 2:
        return web.json_response({"pesan": "Nama lengkap minimal 2 karakter."}, status=400)
    if "@" not in email or "." not in email.split("@")[-1]:
        return web.json_response({"pesan": "Masukkan alamat email yang valid."}, status=400)
    if len(kata_sandi) < 6:
        return web.json_response({"pesan": "Kata sandi minimal 6 karakter."}, status=400)

    sandi_hash, garam = hash_kata_sandi(kata_sandi)
    waktu_kini = datetime.datetime.now(datetime.timezone.utc).isoformat()

    try:
        with buka_koneksi_db() as kon:
            kursor = kon.execute(
                """
                INSERT INTO pengguna (nama, email, kata_sandi_hash, garam, program_studi, level_bahasa, dibuat_pada)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (nama, email, sandi_hash, garam, program_studi, level_bahasa, waktu_kini),
            )
            uid = kursor.lastrowid
            catat_aktivitas_hari_ini(kon, uid, 5)
            pengguna = kon.execute("SELECT * FROM pengguna WHERE id = ?", (uid,)).fetchone()
            profil = hitung_ringkasan_pengguna(kon, pengguna)
    except sqlite3.IntegrityError:
        return web.json_response({"pesan": "Email sudah terdaftar. Silakan masuk dengan akun Anda."}, status=409)

    token = buat_token_sesi(uid, email)
    return web.json_response({"token": token, "pengguna": profil}, status=201)


async def api_masuk(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"pesan": "Format permintaan tidak valid."}, status=400)

    email = str(body.get("email") or "").strip().lower()
    kata_sandi = str(body.get("kataSandi") or "")

    with buka_koneksi_db() as kon:
        pengguna = kon.execute("SELECT * FROM pengguna WHERE email = ?", (email,)).fetchone()
        if not pengguna:
            return web.json_response({"pesan": "Email atau kata sandi tidak cocok."}, status=401)
        sandi_cek, _ = hash_kata_sandi(kata_sandi, pengguna["garam"])
        if not hmac.compare_digest(sandi_cek, pengguna["kata_sandi_hash"]):
            return web.json_response({"pesan": "Email atau kata sandi tidak cocok."}, status=401)
        profil = hitung_ringkasan_pengguna(kon, pengguna)

    token = buat_token_sesi(pengguna["id"], pengguna["email"])
    return web.json_response({"token": token, "pengguna": profil})


async def api_profil_ambil(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Sesi tidak valid. Silakan masuk kembali."}, status=401)
    with buka_koneksi_db() as kon:
        profil = hitung_ringkasan_pengguna(kon, pengguna)
    return web.json_response({"pengguna": profil})


async def api_profil_ubah(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Sesi tidak valid."}, status=401)
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"pesan": "Format data tidak valid."}, status=400)

    nama = str(body.get("nama") or pengguna["nama"]).strip() or pengguna["nama"]
    prodi = str(body.get("programStudi") or pengguna["program_studi"]).strip() or pengguna["program_studi"]
    level = str(body.get("levelBahasa") or pengguna["level_bahasa"]).strip().lower()
    if level not in ("pemula", "menengah", "lanjutan"):
        level = pengguna["level_bahasa"]
    suara = str(body.get("suaraTts") or pengguna["suara_tts"]).strip().upper()
    if suara not in ("F1", "F2", "F3", "F4", "F5"):
        suara = pengguna["suara_tts"]
    try:
        target_menit = max(5, min(180, int(body.get("targetMenit", pengguna["target_menit"]))))
    except Exception:
        target_menit = pengguna["target_menit"]

    with buka_koneksi_db() as kon:
        kon.execute(
            """
            UPDATE pengguna
            SET nama = ?, program_studi = ?, level_bahasa = ?, target_menit = ?, suara_tts = ?
            WHERE id = ?
            """,
            (nama, prodi, level, target_menit, suara, pengguna["id"]),
        )
        baris_baru = kon.execute("SELECT * FROM pengguna WHERE id = ?", (pengguna["id"],)).fetchone()
        profil = hitung_ringkasan_pengguna(kon, baris_baru)
    return web.json_response({"pengguna": profil})


# --- Endpoint Progres Kurikulum ---

async def api_progres_ambil(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    with buka_koneksi_db() as kon:
        daftar = [
            {
                "slugUnit": r["slug_unit"],
                "selesai": bool(r["selesai"]),
                "skorKuis": r["skor_kuis"],
                "diperbaruiPada": r["diperbarui_pada"],
            }
            for r in kon.execute(
                "SELECT slug_unit, selesai, skor_kuis, diperbarui_pada FROM progres_unit WHERE pengguna_id = ?",
                (pengguna["id"],),
            ).fetchall()
        ]
    return web.json_response({"progres": daftar})


async def api_progres_simpan(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    body = await request.json()
    slug = str(body.get("slugUnit") or "").strip()
    if not slug:
        return web.json_response({"pesan": "slugUnit wajib diisi."}, status=400)
    skor = max(0, min(100, int(body.get("skorKuis", 100))))
    menit = max(1, min(90, int(body.get("menitBelajar", 10))))
    waktu = datetime.datetime.now(datetime.timezone.utc).isoformat()

    with buka_koneksi_db() as kon:
        kon.execute(
            """
            INSERT INTO progres_unit (pengguna_id, slug_unit, selesai, skor_kuis, diperbarui_pada)
            VALUES (?, ?, 1, ?, ?)
            ON CONFLICT(pengguna_id, slug_unit)
            DO UPDATE SET selesai = 1, skor_kuis = MAX(skor_kuis, excluded.skor_kuis), diperbarui_pada = excluded.diperbarui_pada
            """,
            (pengguna["id"], slug, skor, waktu),
        )
        catat_aktivitas_hari_ini(kon, pengguna["id"], menit)
        baris = kon.execute("SELECT * FROM pengguna WHERE id = ?", (pengguna["id"],)).fetchone()
        profil = hitung_ringkasan_pengguna(kon, baris)
    return web.json_response({"tersimpan": True, "pengguna": profil})


# --- Endpoint Bank Soal & Riwayat TOEFL ITP (140 Soal) ---

async def api_toefl_bank(request: web.Request) -> web.Response:
    bank = muat_bank_toefl()
    mode = (request.query.get("mode") or "penuh").strip().lower()
    soal_semua = bank.get("soal", [])

    if mode == "listening":
        soal = [s for s in soal_semua if s.get("bagian") == "listening"]
    elif mode == "structure":
        soal = [s for s in soal_semua if s.get("bagian") == "structure"]
    elif mode == "reading":
        soal = [s for s in soal_semua if s.get("bagian") == "reading"]
    elif mode == "diagnostik":
        # 10 Listening + 10 Structure + 10 Reading (1 wacana penuh) = 30 soal diagnostik cepat
        l = [s for s in soal_semua if s.get("bagian") == "listening"][:10]
        st = [s for s in soal_semua if s.get("bagian") == "structure"][:10]
        r = [s for s in soal_semua if s.get("bagian") == "reading"][:10]
        soal = l + st + r
    else:
        soal = soal_semua

    return web.json_response(
        {
            "mode": mode,
            "ringkasan": bank.get("ringkasan", {}),
            "wacana": bank.get("wacana", []),
            "totalSoal": len(soal),
            "soal": soal,
        }
    )


async def api_toefl_riwayat(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    with buka_koneksi_db() as kon:
        riwayat = [
            {
                "id": r["id"],
                "mode": r["mode"],
                "benarListening": r["benar_listening"],
                "benarStructure": r["benar_structure"],
                "benarReading": r["benar_reading"],
                "totalSoal": r["total_soal"],
                "skorSkala": r["skor_skala"],
                "levelCefr": r["level_cefr"],
                "durasiDetik": r["durasi_detik"],
                "dibuatPada": r["dibuat_pada"],
            }
            for r in kon.execute(
                "SELECT * FROM hasil_toefl WHERE pengguna_id = ? ORDER BY id DESC LIMIT 30",
                (pengguna["id"],),
            ).fetchall()
        ]
    return web.json_response({"riwayat": riwayat})


async def api_toefl_simpan(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    body = await request.json()
    mode = str(body.get("mode") or "penuh")
    benar_l = int(body.get("benarListening", 0))
    benar_s = int(body.get("benarStructure", 0))
    benar_r = int(body.get("benarReading", 0))
    total = max(1, int(body.get("totalSoal", 140)))
    skor_skala = max(310, min(677, int(body.get("skorSkala", 310))))
    cefr = str(body.get("levelCefr") or "B1")
    durasi = max(0, int(body.get("durasiDetik", 0)))
    waktu = datetime.datetime.now(datetime.timezone.utc).isoformat()

    with buka_koneksi_db() as kon:
        kon.execute(
            """
            INSERT INTO hasil_toefl
            (pengguna_id, mode, benar_listening, benar_structure, benar_reading, total_soal, skor_skala, level_cefr, durasi_detik, dibuat_pada)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (pengguna["id"], mode, benar_l, benar_s, benar_r, total, skor_skala, cefr, durasi, waktu),
        )
        catat_aktivitas_hari_ini(kon, pengguna["id"], max(5, durasi // 60))
        baris = kon.execute("SELECT * FROM pengguna WHERE id = ?", (pengguna["id"],)).fetchone()
        profil = hitung_ringkasan_pengguna(kon, baris)
    return web.json_response({"tersimpan": True, "pengguna": profil}, status=201)


# --- Endpoint Kartu Kosakata Pribadi (Flashcards) ---

async def api_kartu_ambil(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    with buka_koneksi_db() as kon:
        daftar = [
            {
                "id": r["id"],
                "kata": r["kata"],
                "artiId": r["arti_id"],
                "contoh": r["contoh"],
                "statusHafal": r["status_hafal"],
                "dibuatPada": r["dibuat_pada"],
            }
            for r in kon.execute(
                "SELECT * FROM kartu_kosakata WHERE pengguna_id = ? ORDER BY id DESC LIMIT 200",
                (pengguna["id"],),
            ).fetchall()
        ]
    return web.json_response({"kartu": daftar})


async def api_kartu_simpan(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    body = await request.json()
    kata = str(body.get("kata") or "").strip().lower()
    if not kata:
        return web.json_response({"pesan": "Kata wajib diisi."}, status=400)
    arti_id = str(body.get("artiId") or "").strip()
    contoh = str(body.get("contoh") or "").strip()
    status_hafal = str(body.get("statusHafal") or "dipelajari").strip()
    waktu = datetime.datetime.now(datetime.timezone.utc).isoformat()

    with buka_koneksi_db() as kon:
        kon.execute(
            """
            INSERT INTO kartu_kosakata (pengguna_id, kata, arti_id, contoh, status_hafal, dibuat_pada)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(pengguna_id, kata)
            DO UPDATE SET arti_id = excluded.arti_id, contoh = excluded.contoh, status_hafal = excluded.status_hafal
            """,
            (pengguna["id"], kata, arti_id, contoh, status_hafal, waktu),
        )
        catat_aktivitas_hari_ini(kon, pengguna["id"], 2)
    return web.json_response({"tersimpan": True}, status=201)


async def api_kartu_hapus(request: web.Request) -> web.Response:
    pengguna = ambil_pengguna_dari_request(request)
    if not pengguna:
        return web.json_response({"pesan": "Perlu masuk akun."}, status=401)
    kata = request.match_info.get("kata", "").strip().lower()
    with buka_koneksi_db() as kon:
        kon.execute("DELETE FROM kartu_kosakata WHERE pengguna_id = ? AND kata = ?", (pengguna["id"], kata))
    return web.json_response({"terhapus": True})


# --- Endpoint Leksikon 645.534+ Kata & Kamus EN-ID ---

async def api_kamus_jelajah(request: web.Request) -> web.Response:
    muat_leksikon_jika_perlu()
    kueri = (request.query.get("q") or "").strip().lower()
    huruf = (request.query.get("huruf") or "").strip().lower()
    try:
        halaman = max(1, int(request.query.get("halaman", "1")))
        batas = max(10, min(80, int(request.query.get("batas", "32"))))
    except ValueError:
        halaman, batas = 1, 32

    if kueri:
        sumber = _cache_leksikon_per_huruf.get(kueri[0], _cache_leksikon_semua) if kueri[0].isalpha() else _cache_leksikon_semua
        awal_cocok = [k for k in sumber if k.lower().startswith(kueri)]
        if len(awal_cocok) < batas:
            set_awal = set(awal_cocok)
            mengandung = [k for k in _cache_leksikon_semua if kueri in k.lower() and k not in set_awal][: batas * 2]
            hasil = awal_cocok + mengandung
        else:
            hasil = awal_cocok
    elif huruf and huruf in _cache_leksikon_per_huruf:
        hasil = _cache_leksikon_per_huruf[huruf]
    else:
        # Tampilkan entri dengan terjemahan Indonesia lokal di halaman depan agar langsung bermanfaat
        kata_berarti = sorted(_cache_kamus_id.keys())
        set_berarti = set(kata_berarti)
        hasil = kata_berarti + [k for k in _cache_leksikon_semua[:500] if k.lower() not in set_berarti]

    total_cocok = len(hasil) if (kueri or huruf) else len(_cache_leksikon_semua)
    total_halaman = max(1, (len(hasil) + batas - 1) // batas)
    mulai = (halaman - 1) * batas
    potongan = hasil[mulai : mulai + batas]

    daftar_entri = []
    for kata in potongan:
        info_id = _cache_kamus_id.get(kata.lower())
        if isinstance(info_id, list) and info_id:
            arti = str(info_id[0] or "")
            kelas = str(info_id[1] or "") if len(info_id) > 1 else ""
            contoh = str(info_id[2] or "") if len(info_id) > 2 else ""
        elif isinstance(info_id, dict):
            arti = info_id.get("arti", "")
            kelas = info_id.get("kelas", "")
            contoh = info_id.get("contoh", "")
        elif isinstance(info_id, str):
            arti, kelas, contoh = info_id, "", ""
        else:
            arti, kelas, contoh = "", "", ""
        daftar_entri.append(
            {
                "kata": kata,
                "artiId": arti,
                "kelasKata": kelas,
                "contoh": contoh,
                "adaArtiLokal": bool(arti),
            }
        )

    return web.json_response(
        {
            "totalLeksikon": len(_cache_leksikon_semua),
            "totalTerjemahanLokal": len(_cache_kamus_id),
            "totalCocok": total_cocok,
            "halaman": halaman,
            "totalHalaman": total_halaman,
            "entri": daftar_entri,
        }
    )


async def api_kamus_detail(request: web.Request) -> web.Response:
    muat_leksikon_jika_perlu()
    kata = (request.query.get("kata") or "").strip().lower()
    if not kata:
        return web.json_response({"pesan": "Parameter kata wajib diisi."}, status=400)

    info_lokal = _cache_kamus_id.get(kata)
    if isinstance(info_lokal, list) and info_lokal:
        arti_id = str(info_lokal[0] or "")
        kelas_lokal = str(info_lokal[1] or "") if len(info_lokal) > 1 else ""
        contoh_lokal = str(info_lokal[2] or "") if len(info_lokal) > 2 else ""
    elif isinstance(info_lokal, dict):
        arti_id = info_lokal.get("arti", "")
        kelas_lokal = info_lokal.get("kelas", "")
        contoh_lokal = info_lokal.get("contoh", "")
    elif isinstance(info_lokal, str):
        arti_id, kelas_lokal, contoh_lokal = info_lokal, "", ""
    else:
        arti_id, kelas_lokal, contoh_lokal = "", "", ""

    hasil: dict[str, Any] = {
        "kata": kata,
        "terdaftarDiLeksikon": kata in _cache_leksikon_set,
        "artiId": arti_id,
        "fonetik": "",
        "definisi": [],
        "sinonim": [],
    }
    if arti_id:
        hasil["definisi"].append(
            {
                "kelasKata": kelas_lokal or "umum",
                "makna": arti_id,
                "contoh": contoh_lokal,
            }
        )

    # Perkaya definisi bahasa Inggris dan fonetik dari Free Dictionary API (gratis tanpa kunci)
    try:
        timeout = aiohttp.ClientTimeout(total=4)
        async with aiohttp.ClientSession(timeout=timeout) as sesi:
            async with sesi.get(f"https://api.dictionaryapi.dev/api/v2/entries/en/{kata}") as resp:
                if resp.status == 200:
                    data = await resp.json()
                    if isinstance(data, list) and data:
                        pertama = data[0]
                        hasil["fonetik"] = pertama.get("phonetic") or next(
                            (p.get("text", "") for p in pertama.get("phonetics", []) if p.get("text")),
                            "",
                        )
                        sinonim_kumpul: list[str] = []
                        for makna in pertama.get("meanings", [])[:3]:
                            part = makna.get("partOfSpeech", "")
                            for d in makna.get("definitions", [])[:2]:
                                hasil["definisi"].append(
                                    {
                                        "kelasKata": part,
                                        "makna": d.get("definition", ""),
                                        "contoh": d.get("example", ""),
                                    }
                                )
                            sinonim_kumpul.extend(makna.get("synonyms", [])[:4])
                        hasil["sinonim"] = list(dict.fromkeys(sinonim_kumpul))[:8]
    except Exception:
        pass

    return web.json_response(hasil)


# --- Endpoint Kurikulum (51 Unit) & Katalog Video (240+ Video) ---

async def api_kurikulum(request: web.Request) -> web.Response:
    data = muat_kurikulum()
    semester = request.query.get("semester")
    level = (request.query.get("level") or "").strip().lower()
    kueri = (request.query.get("q") or "").strip().lower()

    unit_hasil = data.get("unit", [])
    if semester and semester.isdigit():
        sem_int = int(semester)
        unit_hasil = [u for u in unit_hasil if u.get("semester") == sem_int]
    if level and level != "semua":
        unit_hasil = [u for u in unit_hasil if u.get("level") == level]
    if kueri:
        unit_hasil = [
            u
            for u in unit_hasil
            if kueri in f"{u.get('judul','')} {u.get('topik','')} {u.get('fokusGrammar','')} {u.get('ringkasan','')}".lower()
        ]

    return web.json_response(
        {
            "totalUnit": len(data.get("unit", [])),
            "ringkasanSemester": data.get("ringkasanSemester", []),
            "unit": unit_hasil,
        }
    )


async def api_video(request: web.Request) -> web.Response:
    semua = muat_katalog_video()
    kueri = (request.query.get("q") or "").strip().lower()
    level = (request.query.get("level") or "").strip().lower()
    kategori = (request.query.get("kategori") or "").strip().lower()
    sumber = (request.query.get("sumber") or "").strip().lower()
    try:
        halaman = max(1, int(request.query.get("halaman", "1")))
        batas = max(6, min(60, int(request.query.get("batas", "24"))))
    except ValueError:
        halaman, batas = 1, 24

    terfilter = semua
    if level and level != "semua":
        terfilter = [v for v in terfilter if str(v.get("level", "")).lower() == level]
    if kategori and kategori != "semua":
        terfilter = [v for v in terfilter if str(v.get("kategori", "")).lower() == kategori]
    if sumber == "lokal":
        terfilter = [v for v in terfilter if not v.get("youtubeId")]
    elif sumber == "youtube":
        terfilter = [v for v in terfilter if bool(v.get("youtubeId"))]
    if kueri:
        terfilter = [
            v
            for v in terfilter
            if kueri in f"{v.get('judul','')} {v.get('filmSumber','')} {v.get('fokusMateri','')} {v.get('deskripsi','')}".lower()
        ]

    daftar_kategori = sorted({str(v.get("kategori", "umum")) for v in semua if v.get("kategori")})
    total_cocok = len(terfilter)
    total_halaman = max(1, (total_cocok + batas - 1) // batas)
    mulai = (halaman - 1) * batas

    return web.json_response(
        {
            "totalSemua": len(semua),
            "totalCocok": total_cocok,
            "halaman": halaman,
            "totalHalaman": total_halaman,
            "kategoriTersedia": daftar_kategori,
            "video": terfilter[mulai : mulai + batas],
        }
    )


# --- Endpoint Halaman Studio 3D Sela ---

async def halaman_studio_3d(request: web.Request) -> web.StreamResponse:
    jalur = DIREKTORI_STATIC_3D / "studio-sela.html"
    if not jalur.exists():
        return web.Response(text="Studio 3D Sela belum tersedia.", status=404)
    return web.FileResponse(jalur, headers={"Cache-Control": "no-cache"})


def daftarkan_rute_mobile(app: web.Application) -> None:
    """Mendaftarkan seluruh rute API mobile, basis data SQLite, dan berkas statis 3D/media."""
    inisialisasi_basis_data()

    app.router.add_post("/api/auth/daftar", api_daftar)
    app.router.add_post("/api/auth/masuk", api_masuk)
    app.router.add_get("/api/auth/profil", api_profil_ambil)
    app.router.add_put("/api/auth/profil", api_profil_ubah)

    app.router.add_get("/api/progres", api_progres_ambil)
    app.router.add_post("/api/progres", api_progres_simpan)

    app.router.add_get("/api/toefl/bank", api_toefl_bank)
    app.router.add_get("/api/toefl/riwayat", api_toefl_riwayat)
    app.router.add_post("/api/toefl/simpan", api_toefl_simpan)

    app.router.add_get("/api/kosakata/kartu", api_kartu_ambil)
    app.router.add_post("/api/kosakata/kartu", api_kartu_simpan)
    app.router.add_delete("/api/kosakata/kartu/{kata}", api_kartu_hapus)

    app.router.add_get("/api/kamus/jelajah", api_kamus_jelajah)
    app.router.add_get("/api/kamus/detail", api_kamus_detail)

    app.router.add_get("/api/kurikulum", api_kurikulum)
    app.router.add_get("/api/video", api_video)

    app.router.add_get("/studio-3d-sela", halaman_studio_3d)
    if DIREKTORI_STATIC_3D.exists():
        app.router.add_static("/static-3d", str(DIREKTORI_STATIC_3D), show_index=False)
    if DIREKTORI_MEDIA.exists():
        app.router.add_static("/media", str(DIREKTORI_MEDIA), show_index=False)
