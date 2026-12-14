from fractions import Fraction

import av
import numpy as np
from aiortc import AudioStreamTrack

from src.audio.echo_manager import EchoCancellationManager

resampler = av.AudioResampler(format="s16", layout="mono", rate=48000)


class SelaAudioTrack(AudioStreamTrack):
    """Bidirectional WebRTC audio track with AEC and Sela local voice override support."""

    kind = "audio"

    def __init__(self, sela_ai, track):
        super().__init__()
        self.track = track
        self.sample_rate = 48000
        self.sela_ai = sela_ai
        self.echo_manager = EchoCancellationManager(enable_echo_cancellation=True, enable_debug=False)

    def empty_frame(self):
        samples = np.zeros(960, dtype=np.int16)
        new_frame = av.AudioFrame.from_ndarray(samples.reshape(1, -1), format="s16", layout="mono")
        new_frame.sample_rate = self.sample_rate
        new_frame.pts = 0
        return new_frame

    async def recv(self):
        original_frame = await self.track.recv()

        # Prioritaskan antrean audio identitas Sela (Supertonic Female TTS) bila aktif
        if self.sela_ai.local_tts_queue:
            samples = self.sela_ai.local_tts_queue.popleft()
            self.echo_manager.update_reference_audio(samples)

            # Buang audio upstream yang tertekan selama override berlangsung
            if self.sela_ai.suppress_upstream_audio and self.sela_ai.server and self.sela_ai.server.output_audio_queue:
                self.sela_ai.server.output_audio_queue.clear()

            new_frame = av.AudioFrame.from_ndarray(
                samples.reshape(1, -1),
                format="s16",
                layout="mono",
            )
            new_frame.sample_rate = self.sample_rate
            new_frame.pts = original_frame.pts
            new_frame.time_base = Fraction(1, self.sample_rate)
            return new_frame

        if not self.sela_ai.server:
            return self.empty_frame()

        pcm_data = np.frombuffer(original_frame.planes[0], dtype=np.int16)
        cleaned_pcm_data = self.echo_manager.process_microphone_audio(pcm_data)
        await self.sela_ai.server.send_audio(cleaned_pcm_data.tobytes())

        if not self.sela_ai.server:
            return self.empty_frame()

        if self.sela_ai.suppress_upstream_audio:
            if self.sela_ai.server.output_audio_queue:
                self.sela_ai.server.output_audio_queue.clear()
            return self.empty_frame()

        if self.sela_ai.server and self.sela_ai.server.output_audio_queue:
            samples = self.sela_ai.server.output_audio_queue.popleft()
            self.echo_manager.update_reference_audio(samples)

            new_frame = av.AudioFrame.from_ndarray(
                samples.reshape(1, -1),
                format="s16",
                layout="mono",
            )
            new_frame.sample_rate = self.sample_rate
            new_frame.pts = original_frame.pts
            new_frame.time_base = Fraction(1, self.sample_rate)
            return new_frame

        return self.empty_frame()

    def get_echo_cancellation_stats(self):
        return self.echo_manager.get_statistics()

    def set_echo_cancellation_enabled(self, enabled):
        self.echo_manager.set_parameters(enable_echo_cancellation=enabled)

    def configure_echo_cancellation(self, **kwargs):
        self.echo_manager.set_parameters(**kwargs)

    def reset_echo_cancellation(self):
        self.echo_manager.reset()
