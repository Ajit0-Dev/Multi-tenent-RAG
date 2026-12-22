import os
import hashlib
import edge_tts
import asyncio
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import logging

router = APIRouter(prefix="/api/voice", tags=["voice"])
logger = logging.getLogger(__name__)

# Cache directory for audio files
CACHE_DIR = "voice_cache"
os.makedirs(CACHE_DIR, exist_ok=True)

class TTSRequest(BaseModel):
    text: str
    voice_id: Optional[str] = "en-US-AriaNeural"
    provider: Optional[str] = "edge-tts" # "edge-tts" or "elevenlabs"

VOICE_MAPPING = {
    "female-1": "en-US-AriaNeural",
    "male-1": "en-US-GuyNeural",
    "female-2": "en-GB-SoniaNeural",
    "male-2": "en-GB-ThomasNeural",
    "female-3": "es-ES-ElviraNeural",
    "male-3": "es-ES-AlvaroNeural",
}

async def generate_edge_tts(text: str, voice: str, rate: float = 1.0, pitch: float = 1.0, volume: float = 1.0):
    """Generator for Edge-TTS audio stream with speed, pitch, and volume control."""
    # Resolve legacy IDs
    actual_voice = VOICE_MAPPING.get(voice, voice)
    
    # edge-tts expects strings like "+10%", "-20%" for rate and volume
    def to_percent_str(value: float) -> str:
        percent = int((value - 1.0) * 100)
        return f"{percent:+d}%"
    
    # pitch expects strings like "+10Hz", "-10Hz"
    def to_hz_str(value: float) -> str:
        hz = int((value - 1.0) * 50) # Assuming 1.0 is 0Hz, and 2.0 is +50Hz
        return f"{hz:+d}Hz"
        
    rate_str = to_percent_str(rate)
    pitch_str = to_hz_str(pitch)
    vol_str = to_percent_str(volume)

    
    communicate = edge_tts.Communicate(
        text, 
        actual_voice,
        rate=rate_str,
        pitch=pitch_str,
        volume=vol_str
    )
    
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            yield chunk["data"]

@router.get("/tts")
async def text_to_speech_stream(
    text: str = Query(..., description="Text to convert to speech"),
    voice_id: str = Query("en-US-AriaNeural", description="Voice ID to use"),
    provider: str = Query("edge-tts", description="TTS Provider"),
    rate: float = Query(1.0, description="Speech rate (0.5 to 2.0)"),
    pitch: float = Query(1.0, description="Voice pitch (0.5 to 2.0)"),
    volume: float = Query(1.0, description="Audio volume (0.0 to 1.0)")
):
    """
    Stream text-to-speech audio.
    Example: /api/voice/tts?text=Hello world&voice_id=en-US-AriaNeural&rate=1.2&pitch=0.8
    """
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    try:
        if provider == "edge-tts" or provider == "elevenlabs": # Fallback handling built-in
            return StreamingResponse(
                generate_edge_tts(text, voice_id, rate, pitch, volume),
                media_type="audio/mpeg"
            )
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported provider: {provider}")

            
    except Exception as e:
        logger.error(f"TTS Error: {e}")
        # If the requested voice fails, try the default Aria voice
        if voice_id != "en-US-AriaNeural":
             return StreamingResponse(
                generate_edge_tts(text, "en-US-AriaNeural"),
                media_type="audio/mpeg"
            )
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/voices")
async def get_voices(provider: str = "edge-tts", locale: Optional[str] = None):
    """Get list of available voices for a provider."""
    if provider == "edge-tts":
        voices_manager = await edge_tts.VoicesManager.create()
        if locale:
            all_voices = voices_manager.find(Locale=locale)
        else:
            # Return a curated list of high-quality multilingual voices if no locale specified
            # to avoid overwhelming the frontend with hundreds of voices
            locales = ["en-US", "en-GB", "hi-IN", "es-ES", "fr-FR", "de-DE"]
            all_voices = [v for v in voices_manager.voices if v["Locale"] in locales]
            
        return [{"id": v["ShortName"], "name": v["FriendlyName"], "gender": v["Gender"], "locale": v["Locale"]} for v in all_voices]
    return []
