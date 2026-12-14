import asyncio
import io
import json
import logging
import os
import sys

import av
import numpy as np
from aiohttp import web
from aiortc import RTCConfiguration, RTCPeerConnection, RTCSessionDescription
from xiaozhi_sdk import XiaoZhiWebsocket

from src.config import DEFAULT_MAC_ADDR, OTA_URL, PORT, SELA_ENGLISH_ROLES
from src.config.ice_config import ice_config
from src.mobile_api import daftarkan_rute_mobile, muat_leksikon_jika_perlu
from src.server import SelaAiServer, sanitize_brand_text
from src.track.audio import SelaAudioTrack
from src.track.video import SelaVideoTrack
from src.tts_supertonic import FEMALE_VOICES, supertonic_engine

logging.basicConfig(
    stream=sys.stdout,
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)
logging.getLogger("aioice.ice").setLevel(logging.WARNING)

pcs = set()


def get_client_ip(request):
    for header in ("X-Real-IP", "X-Forwarded-For", "CF-Connecting-IP", "X-Client-IP"):
        val = request.headers.get(header)
        if val and val != "unknown":
            return val.split(",")[0].strip()
    return request.remote or "unknown"


@web.middleware
async def cors_middleware(request, handler):
    if request.method == "OPTIONS":
        resp = web.Response(status=204)
    else:
        resp = await handler(request)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    return resp


async def root_info(request):
    return web.json_response(
        {
            "service": "Sela AI English Teacher WebRTC Backend",
            "status": "ok",
            "defaultRole": "Sela AI (English Teacher)",
            "language": "en",
        }
    )


async def health(request):
    return web.json_response({"status": "healthy", "activeConnections": len(pcs)})


async def roles(request):
    return web.json_response({"roles": SELA_ENGLISH_ROLES})


async def ice(request):
    client_ip = get_client_ip(request)
    return web.json_response(ice_config.get_ice_config(client_id=client_ip))


def decode_audio_to_16k_pcm(raw_bytes: bytes) -> bytes:
    """Decodes WebM, MP4, MP3, or WAV uploads into mono 16kHz signed-16-bit PCM bytes."""
    container = av.open(io.BytesIO(raw_bytes))
    resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
    chunks = []
    for frame in container.decode(audio=0):
        for resampled in resampler.resample(frame):
            arr = resampled.to_ndarray()
            chunks.append(arr.astype(np.int16).tobytes())
    container.close()
    return b"".join(chunks)


async def stt_endpoint(request):
    """Transcribes short recorded English audio through Sela AI upstream speech pipeline."""
    mac_addr = DEFAULT_MAC_ADDR
    raw_bytes = b""

    if request.content_type.startswith("multipart/"):
        reader = await request.multipart()
        async for field in reader:
            if field.name == "audio":
                raw_bytes = await field.read()
            elif field.name == "macAddress":
                mac_val = (await field.text()).strip()
                if mac_val:
                    mac_addr = mac_val
    else:
        raw_bytes = await request.read()

    if len(raw_bytes) < 200:
        return web.json_response({"pesan": "Audio sample too short.", "teks": ""}, status=400)

    try:
        pcm_16k = await asyncio.to_thread(decode_audio_to_16k_pcm, raw_bytes)
    except Exception as exc:
        logger.warning("Audio decode failed in /api/stt: %s", exc)
        return web.json_response({"pesan": "Unable to decode uploaded audio.", "teks": ""}, status=400)

    if len(pcm_16k) < 320:
        return web.json_response({"teks": "", "kataTerdeteksi": []}, status=200)

    transcript_text = ""
    done_event = asyncio.Event()

    async def on_ws_msg(msg):
        nonlocal transcript_text
        if msg.get("type") == "stt":
            transcript_text = sanitize_brand_text(str(msg.get("text", "")).strip())
            done_event.set()
        elif msg.get("type") == "tts" and msg.get("state") in ("sentence_start", "stop"):
            done_event.set()

    ws = XiaoZhiWebsocket(
        on_ws_msg,
        ota_url=OTA_URL,
        audio_sample_rate=16000,
        audio_channels=1,
        audio_frame_duration=60,
    )

    try:
        connected = await asyncio.wait_for(ws.init_connection(mac_addr), timeout=8.0)
        if not connected:
            return web.json_response({"pesan": "Unable to reach Sela AI speech server."}, status=502)

        frame_bytes = 1920  # 60ms at 16kHz 16-bit mono
        for offset in range(0, len(pcm_16k), frame_bytes):
            chunk = pcm_16k[offset : offset + frame_bytes]
            if len(chunk) < frame_bytes:
                chunk = chunk + (b"\x00" * (frame_bytes - len(chunk)))
            await ws.send_audio(chunk)
            await asyncio.sleep(0.015)

        try:
            await ws.send_silence_audio(1.0)
            try:
                await asyncio.wait_for(done_event.wait(), timeout=6.0)
            except asyncio.TimeoutError:
                pass
            if getattr(ws, "websocket", None) is not None:
                await ws.send_abort()
        except Exception as exc:
            logger.debug("Upstream WS closed during STT finalize: %s", exc)
    finally:
        try:
            await ws.close()
        except Exception:
            pass

    return web.json_response({"teks": transcript_text, "sumber": "sela-ai-stt"})


async def tts_voices_endpoint(request):
    return web.json_response({"voices": FEMALE_VOICES, "defaultVoice": "F1", "engine": "supertonic-3"})


async def tts_endpoint(request):
    """Synthesizes clear female WAV audio using local Supertonic ONNX."""
    try:
        if request.method == "GET":
            q = request.rel_url.query
            text = q.get("text") or q.get("teks") or ""
            voice_id = q.get("voice") or q.get("suara") or "F1"
            lang = q.get("lang") or q.get("bahasa") or "en"
            speed_raw = q.get("speed") or q.get("kecepatan") or "1.0"
        else:
            payload = await request.json()
            text = str(payload.get("text") or payload.get("teks") or "")
            voice_id = str(payload.get("voice") or payload.get("suara") or "F1")
            lang = str(payload.get("lang") or payload.get("bahasa") or "en")
            speed_raw = str(payload.get("speed") or payload.get("kecepatan") or "1.0")

        try:
            speed = float(speed_raw)
        except ValueError:
            speed = 1.0

        wav_bytes = await supertonic_engine.synthesize_wav(
            text=text,
            voice_id=voice_id,
            lang=lang,
            speed=speed,
        )
        return web.Response(
            body=wav_bytes,
            status=200,
            headers={
                "Content-Type": "audio/wav",
                "Cache-Control": "public, max-age=86400",
                "X-TTS-Engine": "Supertonic-Female",
            },
        )
    except ValueError as exc:
        return web.json_response({"pesan": str(exc)}, status=400)
    except Exception as exc:
        logger.exception("Supertonic TTS failed: %s", exc)
        return web.json_response({"pesan": f"Supertonic TTS error: {exc}"}, status=500)


async def offer(request):
    params = await request.json()
    _offer = RTCSessionDescription(sdp=params["sdp"], type=params["type"])
    client_ip = get_client_ip(request)

    ice_servers = ice_config.get_server_ice_servers(client_ip=client_ip)
    configuration = RTCConfiguration(iceServers=ice_servers, bundlePolicy="max-bundle")
    pc = RTCPeerConnection(configuration=configuration)
    pcs.add(pc)

    pc.client_ip = client_ip
    pc.mac_address = params.get("macAddress") or DEFAULT_MAC_ADDR

    await start_webrtc_session(pc, _offer)

    return web.json_response(
        {"sdp": pc.localDescription.sdp, "type": pc.localDescription.type}
    )


async def start_webrtc_session(pc, offer_desc):
    sela_ai = SelaAiServer(pc)

    @pc.on("datachannel")
    def on_datachannel(channel):
        sela_ai.client_channel = channel

        @channel.on("message")
        async def on_message(message):
            logger.info("Client DataChannel message [%s %s]: %s", pc.mac_address, pc.client_ip, message)
            if sela_ai.server is None or getattr(sela_ai.server, "websocket", None) is None:
                try:
                    await sela_ai.start()
                except Exception as exc:
                    logger.warning("Failed starting SelaAiServer in on_message: %s", exc)
                    return
            if sela_ai.server is None or getattr(sela_ai.server, "websocket", None) is None:
                return

            try:
                payload = json.loads(message)
            except Exception:
                return

            msg_type = payload.get("type", "")
            if msg_type == "abort":
                try:
                    await sela_ai.server.send_abort()
                except Exception as exc:
                    logger.debug("send_abort skipped: %s", exc)
                return

            if msg_type == "wake":
                wake_word = str(payload.get("text") or "Hi Sela!").strip()[:80]
                if wake_word:
                    lower_w = wake_word.lower()
                    if any(k in lower_w for k in ("hi sela", "hello sela", "who are you", "your name")):
                        await sela_ai.speak_as_sela(
                            "Hi there! I'm Sela, your English conversation partner. Tell me about your day or any topic you want to practice in English!"
                        )
                        return
                    try:
                        await sela_ai.server.send_text(wake_word[:22])
                    except Exception as exc:
                        logger.debug("wake send_text skipped: %s", exc)
                return

            if sela_ai.server.output_audio_queue:
                return

            touch_dict = {
                "doublehit": {
                    "Head": "Hi Sela!",
                    "Face": "Hello Sela!",
                    "Body": "Let's talk!",
                },
                "swipe": {
                    "Head": "Hi Sela!",
                    "Face": "Hello!",
                },
            }
            send_text = touch_dict.get(payload.get("event", ""), {}).get(payload.get("area", ""), "")
            if send_text:
                try:
                    await sela_ai.server.send_text(send_text)
                except Exception as exc:
                    logger.debug("touch send_text skipped: %s", exc)

    @pc.on("connectionstatechange")
    async def on_connectionstatechange():
        logger.info("PeerConnection state=%s mac=%s ip=%s", pc.connectionState, pc.mac_address, pc.client_ip)
        if pc.connectionState == "connected":
            try:
                await sela_ai.start()
            except Exception as exc:
                logger.warning("SelaAiServer start failed on connected: %s", exc)

        if pc.connectionState in ("failed", "closed", "disconnected"):
            if hasattr(pc, "video_task") and not pc.video_task.done():
                pc.video_task.cancel()
                try:
                    await pc.video_task
                except asyncio.CancelledError:
                    pass
            if sela_ai.server:
                try:
                    await sela_ai.server.close()
                except Exception:
                    pass
                sela_ai.server = None
            await pc.close()
            pcs.discard(pc)

    @pc.on("track")
    def on_track(track):
        if track.kind == "audio":
            t = SelaAudioTrack(sela_ai, track)
            pc.addTrack(t)
            pc.audio_track = t
        elif track.kind == "video":
            async def consume_video():
                while True:
                    try:
                        frame = await track.recv()
                        if sela_ai and sela_ai.server:
                            sela_ai.server.video_frame = frame
                    except asyncio.CancelledError:
                        break
                    except Exception:
                        break

            pc.video_task = asyncio.create_task(consume_video())

    await pc.setRemoteDescription(offer_desc)
    answer = await pc.createAnswer()
    await pc.setLocalDescription(answer)


async def on_startup(app):
    asyncio.create_task(asyncio.to_thread(supertonic_engine.warmup))
    asyncio.create_task(asyncio.to_thread(muat_leksikon_jika_perlu))


async def on_shutdown(app):
    coros = [pc.close() for pc in pcs]
    await asyncio.gather(*coros)
    pcs.clear()


def run():
    app = web.Application(middlewares=[cors_middleware])
    app.on_startup.append(on_startup)
    app.on_shutdown.append(on_shutdown)

    app.router.add_get("/", root_info)
    app.router.add_get("/health", health)
    app.router.add_get("/api/roles", roles)
    app.router.add_get("/api/ice", ice)
    app.router.add_post("/api/offer", offer)
    app.router.add_post("/api/stt", stt_endpoint)
    app.router.add_get("/api/tts/voices", tts_voices_endpoint)
    app.router.add_get("/api/tts", tts_endpoint)
    app.router.add_post("/api/tts", tts_endpoint)
    daftarkan_rute_mobile(app)

    web.run_app(app, host="0.0.0.0", port=PORT)
