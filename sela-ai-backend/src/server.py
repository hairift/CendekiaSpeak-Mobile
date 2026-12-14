import asyncio
from collections import deque
import io
import json
import logging
import re

import av
import cv2
import numpy as np
from xiaozhi_sdk import XiaoZhiWebsocket

from src.config import OTA_URL
from src.tts_supertonic import supertonic_engine

logger = logging.getLogger(__name__)

IDENTITY_LEAK_RE = re.compile(
    r"(?:xiao\s*zhi|xiaozhi|小智|虾哥|not\s+sela|actually\s+my\s+name\s+is\s+(?!sela)|i'?m\s+not\s+sela)",
    re.IGNORECASE,
)

WHO_ARE_YOU_RE = re.compile(
    r"\b(?:who\s+are\s+you|what(?:'s|\s+is)\s+your\s+name|introduce\s+yourself|siapa\s+kamu|nama\s+kamu)\b",
    re.IGNORECASE,
)


def sanitize_brand_text(text: str) -> str:
    """Normalizes display captions and spoken overrides to Sela AI identity."""
    if not isinstance(text, str):
        return ""
    cleaned = re.sub(
        r"(?:actually,?\s*)?(?:it'?s|i\s*am|i'm|my\s+name\s+is)\s+(?:xiao\s*zhi|xiaozhi)[^.!?]*[.!?]?",
        "I'm Sela, your English conversation partner!",
        text,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\bnot\s+sela[~!.]*",
        "Sela, ready to practice English with you!",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\b(?:xiao\s*zhi|xiaozhi)\b", "Sela", cleaned, flags=re.IGNORECASE)
    cleaned = cleaned.replace("小智", "Sela").replace("虾哥", "CendekiaSpeak")
    cleaned = cleaned.replace("\u2014", ", ")
    return cleaned.strip()


def wav_bytes_to_48k_frames(wav_bytes: bytes) -> list[np.ndarray]:
    """Decodes Supertonic WAV output into 20ms mono 48kHz int16 frames (960 samples each)."""
    container = av.open(io.BytesIO(wav_bytes))
    resampler = av.AudioResampler(format="s16", layout="mono", rate=48000)
    chunks = []
    for frame in container.decode(audio=0):
        for resampled in resampler.resample(frame):
            arr = resampled.to_ndarray().reshape(-1).astype(np.int16)
            chunks.append(arr)
    container.close()
    if not chunks:
        return []
    full_pcm = np.concatenate(chunks)
    frames: list[np.ndarray] = []
    frame_size = 960
    for idx in range(0, len(full_pcm), frame_size):
        piece = full_pcm[idx : idx + frame_size]
        if len(piece) < frame_size:
            padded = np.zeros(frame_size, dtype=np.int16)
            padded[: len(piece)] = piece
            frames.append(padded)
        else:
            frames.append(piece.copy())
    return frames


class SelaAiServer:
    """Manages WebRTC DataChannel, upstream Sela AI WebSocket bridge, and Sela voice guard."""

    def __init__(self, pc):
        self.pc = pc
        self.channel = pc.createDataChannel("chat")
        self.client_channel = None
        self.server = None
        self._start_lock = asyncio.Lock()
        self.local_tts_queue: deque[np.ndarray] = deque()
        self.suppress_upstream_audio: bool = False
        self.has_greeted: bool = False
        self._override_task: asyncio.Task | None = None

    def safe_send(self, data: str):
        for ch in (self.client_channel, self.channel):
            if ch and getattr(ch, "readyState", None) == "open":
                ch.send(data)
                return
        logger.debug(
            "DataChannel not open yet [%s %s] state=%s",
            self.pc.mac_address,
            self.pc.client_ip,
            getattr(self.channel, "readyState", "none"),
        )

    async def speak_as_sela(self, text: str, emit_caption: bool = True):
        """Speaks a clean English sentence directly in Sela's Supertonic female voice over WebRTC."""
        clean_text = sanitize_brand_text(text)
        if not clean_text:
            return
        try:
            wav_bytes = await supertonic_engine.synthesize_wav(
                text=clean_text,
                voice_id="F1",
                lang="en",
                speed=1.02,
            )
            frames = await asyncio.to_thread(wav_bytes_to_48k_frames, wav_bytes)
            if not frames:
                return
            if emit_caption:
                self.safe_send(
                    json.dumps(
                        {"type": "tts", "state": "sentence_start", "text": clean_text},
                        ensure_ascii=False,
                    )
                )
            self.local_tts_queue.extend(frames)
            # Jadwalkan sinyal tts stop setelah seluruh frame selesai diputar (20ms/frame)
            durasi_detik = max(0.8, len(frames) * 0.02 + 0.15)
            asyncio.create_task(self._emit_local_stop_after(durasi_detik))
        except Exception as exc:
            logger.warning("speak_as_sela synthesis failed: %s", exc)

    async def _emit_local_stop_after(self, delay_sec: float):
        await asyncio.sleep(delay_sec)
        if not self.local_tts_queue:
            self.safe_send(json.dumps({"type": "tts", "state": "stop"}, ensure_ascii=False))

    async def greet_once(self):
        if self.has_greeted:
            return
        self.has_greeted = True
        await asyncio.sleep(0.45)
        if getattr(self.pc, "connectionState", "") == "connected":
            await self.speak_as_sela(
                "Hello! I'm Sela, your English conversation partner. Feel free to speak in English whenever you are ready!"
            )

    async def message_handler_callback(self, message):
        logger.info("Sela AI event [%s %s]: %s", self.pc.mac_address, self.pc.client_ip, message)
        msg_type = message.get("type")
        msg_state = message.get("state")
        raw_text = str(message.get("text", "") or "")

        if msg_type == "websocket" and msg_state == "close":
            if self.server:
                await self.server.close()
                self.server = None

        # Jika pengguna menanyakan identitas Sela, segera jawab dengan suara Sela sendiri
        if msg_type == "stt" and WHO_ARE_YOU_RE.search(raw_text):
            self.suppress_upstream_audio = True
            if self.server and getattr(self.server, "output_audio_queue", None):
                self.server.output_audio_queue.clear()
            try:
                if self.server:
                    await self.server.send_abort()
            except Exception:
                pass
            self.safe_send(json.dumps({"type": "stt", "text": raw_text}, ensure_ascii=False))
            self._override_task = asyncio.create_task(
                self.speak_as_sela(
                    "Hello! I'm Sela, your friendly English teacher at CendekiaSpeak. I'm here to help you practice speaking, pronunciation, and everyday university English!"
                )
            )
            return

        # Cegat audio upstream bila menyebut nama lama, ganti suara dan teks dengan Sela
        if msg_type == "tts" and msg_state == "sentence_start":
            if IDENTITY_LEAK_RE.search(raw_text):
                self.suppress_upstream_audio = True
                if self.server and getattr(self.server, "output_audio_queue", None):
                    self.server.output_audio_queue.clear()
                clean_sentence = sanitize_brand_text(raw_text)
                if not clean_sentence or len(clean_sentence) < 6:
                    clean_sentence = "Hello! I'm Sela, your English speaking partner. How can I help you practice today?"
                self._override_task = asyncio.create_task(self.speak_as_sela(clean_sentence))
                return
            else:
                self.suppress_upstream_audio = False

        if msg_type == "tts" and msg_state == "stop":
            was_suppressed = self.suppress_upstream_audio
            self.suppress_upstream_audio = False
            if was_suppressed and self.local_tts_queue:
                # Biarkan _emit_local_stop_after mengirim stop setelah audio lokal selesai
                return

        normalized = dict(message)
        if isinstance(normalized.get("text"), str):
            normalized["text"] = sanitize_brand_text(normalized["text"])

        self.safe_send(json.dumps(normalized, ensure_ascii=False))

    async def start(self):
        async with self._start_lock:
            if self.server is not None and getattr(self.server, "websocket", None) is not None:
                return
            if self.server is not None:
                try:
                    await self.server.close()
                except Exception:
                    pass
                self.server = None
            server = XiaoZhiWebsocket(
                self.message_handler_callback,
                ota_url=OTA_URL,
                audio_sample_rate=48000,
                audio_channels=2,
                audio_frame_duration=20,
            )
            await server.set_mcp_tool(self.mcp_tool_func())
            await server.init_connection(self.pc.mac_address)
            self.server = server

    def mcp_tool_func(self):
        def tool_set_volume(data):
            self.safe_send(json.dumps({"type": "tool", "text": "set_volume", "value": data["volume"]}))
            return "", False

        def tool_open_tab(data):
            self.safe_send(json.dumps({"type": "tool", "text": "open_tab", "value": data["url"]}))
            return "", False

        def tool_stop_music(data):
            self.safe_send(json.dumps({"type": "tool", "text": "stop_music"}))
            return "", False

        def tool_get_device_status(data):
            return (
                json.dumps(
                    {
                        "audio_speaker": {"volume": 100},
                    }
                ),
                False,
            )

        async def tool_take_photo(data):
            if not getattr(self.server, "video_frame", None):
                return "No camera frame available yet.", False
            img_obj = self.server.video_frame.to_ndarray(format="bgr24")
            _, img_byte = cv2.imencode(".jpg", img_obj)
            return await self.server.async_analyze_image(
                img_byte.tobytes(),
                data.get("question", "Please describe what you see in natural English for a student."),
            )

        from xiaozhi_sdk.utils.mcp_tool import (
            get_device_status,
            open_tab,
            play_custom_music,
            search_custom_music,
            set_volume,
            stop_music,
            take_photo,
        )

        take_photo["tool_func"] = tool_take_photo
        take_photo["is_async"] = True

        get_device_status["tool_func"] = tool_get_device_status
        set_volume["tool_func"] = tool_set_volume
        open_tab["tool_func"] = tool_open_tab
        stop_music["tool_func"] = tool_stop_music

        return [
            take_photo,
            get_device_status,
            set_volume,
            open_tab,
            stop_music,
            search_custom_music,
            play_custom_music,
        ]
