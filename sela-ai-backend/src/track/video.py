from aiortc import VideoStreamTrack


class SelaVideoTrack(VideoStreamTrack):
    """Receives optional webcam frames so Sela AI can answer visual English questions."""

    kind = "video"

    def __init__(self, sela_ai, track):
        super().__init__()
        self.track = track
        self.sela_ai = sela_ai

    async def recv(self):
        frame = await self.track.recv()
        if self.sela_ai and self.sela_ai.server:
            self.sela_ai.server.video_frame = frame
        return frame
