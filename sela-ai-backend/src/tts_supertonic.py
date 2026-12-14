import asyncio
import io
import logging
import re
from collections import OrderedDict
from threading import Lock
from typing import Dict, List, Optional, Tuple

import soundfile as sf
from supertonic import TTS

logger = logging.getLogger(__name__)

FEMALE_VOICES: List[Dict[str, str]] = [
    {
        "id": "F1",
        "name": "Clara (F1 - Natural Female)",
        "description": "Balanced, warm female voice for daily conversation and vocabulary.",
    },
    {
        "id": "F2",
        "name": "Eleanor (F2 - Clear Academic Female)",
        "description": "Articulated clear female voice ideal for slow dictation and pronunciation.",
    },
    {
        "id": "F3",
        "name": "Sophia (F3 - Friendly Studio Female)",
        "description": "Soft studio female voice for reading transcripts and dialogues.",
    },
    {
        "id": "F4",
        "name": "Maya (F4 - Crisp Instructor Female)",
        "description": "Steady academic female voice for grammar explanations and briefings.",
    },
    {
        "id": "F5",
        "name": "Aria (F5 - Expressive Female)",
        "description": "Lively female voice for movie storytelling and campus presentations.",
    },
]

VALID_FEMALE_IDS = {v["id"] for v in FEMALE_VOICES}
SUPPORTED_LANGS = {"en", "id"}


class SupertonicTtsEngine:
    """Thread-safe singleton Supertonic ONNX TTS synthesizer defaulting to female voices."""

    def __init__(self, max_cache_items: int = 256):
        self._init_lock = Lock()
        self._synth_lock = Lock()
        self._tts: Optional[TTS] = None
        self._styles: Dict[str, object] = {}
        self._cache: "OrderedDict[Tuple[str, str, str, str], bytes]" = OrderedDict()
        self._max_cache_items = max_cache_items

    def _ensure_loaded(self) -> TTS:
        if self._tts is not None:
            return self._tts
        with self._init_lock:
            if self._tts is None:
                logger.info("Loading Supertonic ONNX TTS model (female presets F1-F5)...")
                self._tts = TTS(auto_download=True)
                for vid in ("F1", "F2", "F3", "F4", "F5"):
                    try:
                        self._styles[vid] = self._tts.get_voice_style(vid)
                    except Exception as exc:
                        logger.warning("Failed preloading Supertonic voice %s: %s", vid, exc)
                logger.info("Supertonic ONNX TTS ready (sample_rate=%s)", self._tts.sample_rate)
        return self._tts

    def warmup(self) -> None:
        self._ensure_loaded()

    @staticmethod
    def normalize_voice(voice_id: Optional[str]) -> str:
        raw = (voice_id or "").strip().upper()
        if raw in VALID_FEMALE_IDS:
            return raw
        if raw in ("EN-GB", "SONIA", "EN-GB-SONIANEURAL"):
            return "F2"
        return "F1"

    @staticmethod
    def clean_text(text: str) -> str:
        cleaned = re.sub(r"```[\s\S]*?```", " ", text or "")
        cleaned = re.sub(r"[*_`#>~|]", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:1200]

    def _synthesize_sync(self, text: str, voice_id: str, lang: str, speed: float) -> bytes:
        cleaned = self.clean_text(text)
        if not cleaned:
            raise ValueError("Text to synthesize is empty.")

        norm_voice = self.normalize_voice(voice_id)
        norm_lang = lang if lang in SUPPORTED_LANGS else "en"
        clamped_speed = round(max(0.7, min(2.0, float(speed))), 2)
        cache_key = (cleaned, norm_voice, norm_lang, f"{clamped_speed:.2f}")

        cached = self._cache.get(cache_key)
        if cached is not None:
            self._cache.move_to_end(cache_key)
            return cached

        tts = self._ensure_loaded()
        with self._synth_lock:
            style = self._styles.get(norm_voice)
            if style is None:
                style = tts.get_voice_style(norm_voice)
                self._styles[norm_voice] = style

            wav, _ = tts.synthesize(
                text=cleaned,
                voice_style=style,
                total_steps=6,
                speed=clamped_speed,
                lang=norm_lang,
            )

            buf = io.BytesIO()
            sf.write(buf, wav.squeeze(), tts.sample_rate, format="WAV", subtype="PCM_16")
            wav_bytes = buf.getvalue()

            self._cache[cache_key] = wav_bytes
            if len(self._cache) > self._max_cache_items:
                self._cache.popitem(last=False)
            return wav_bytes

    async def synthesize_wav(
        self,
        text: str,
        voice_id: str = "F1",
        lang: str = "en",
        speed: float = 1.0,
    ) -> bytes:
        return await asyncio.to_thread(self._synthesize_sync, text, voice_id, lang, speed)


supertonic_engine = SupertonicTtsEngine()
