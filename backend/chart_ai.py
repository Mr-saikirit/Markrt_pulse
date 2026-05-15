# chart_ai.py — uses new google-genai SDK (not the old google-generativeai)
# Run this first:  pip install -q -U google-genai

import os
import json
import re
from fastapi import APIRouter, UploadFile, File, HTTPException
from datetime import datetime

router = APIRouter()

_GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")

ANALYSIS_PROMPT = """
You are a professional Indian stock market technical analyst with 20 years of experience in NSE/BSE markets.

Analyze this stock chart image with extreme precision. Look for:
1. Candlestick patterns (Doji, Hammer, Engulfing, Shooting Star, Morning Star, Evening Star, etc.)
2. Chart patterns (Head & Shoulders, Double Top/Bottom, Triangle, Flag, Pennant, Cup & Handle)
3. Support and resistance levels (identify the most critical ones)
4. Trend direction (uptrend, downtrend, sideways)
5. Volume analysis if visible
6. Moving average positions if visible
7. Any visible indicators (RSI, MACD, Bollinger Bands)

Based on your analysis, provide a TRADING SIGNAL with PRECISE entry and exit prices.

You MUST respond with ONLY a valid JSON object in exactly this format (no markdown, no explanation outside JSON):

{
  "signal": "BUY" or "SELL" or "NEUTRAL",
  "confidence": <number 0-100>,
  "pattern_detected": "<main chart pattern name>",
  "trend": "UPTREND" or "DOWNTREND" or "SIDEWAYS",
  "timeframe": "<estimated timeframe visible in chart>",
  "entry": {
    "price": <number or null if cannot determine>,
    "type": "MARKET" or "LIMIT",
    "description": "<why this entry>"
  },
  "targets": [
    { "level": 1, "price": <number>, "description": "<reason>" },
    { "level": 2, "price": <number>, "description": "<reason>" }
  ],
  "stop_loss": {
    "price": <number or null>,
    "description": "<why this stop>"
  },
  "risk_reward": "<e.g. 1:2.5>",
  "support_levels": [<price1>, <price2>],
  "resistance_levels": [<price1>, <price2>],
  "key_observations": [
    "<observation 1>",
    "<observation 2>",
    "<observation 3>",
    "<observation 4>",
    "<observation 5>"
  ],
  "candlestick_patterns": ["<pattern1>", "<pattern2>"],
  "analysis": "<3-4 sentence comprehensive analysis>",
  "intraday_suitable": true or false,
  "swing_suitable": true or false
}
"""


def _parse_gemini_response(text: str) -> dict:
    text = re.sub(r"```(?:json)?", "", text).strip().strip("`").strip()
    start = text.find("{")
    end   = text.rfind("}") + 1
    if start == -1 or end == 0:
        raise ValueError("No JSON found in response")
    return json.loads(text[start:end])


@router.post("/analyze-chart")
async def analyze_chart(file: UploadFile = File(...)):
    if not _GEMINI_KEY:
        raise HTTPException(500, "GEMINI_API_KEY not configured in .env")

    if not file.content_type.startswith("image/"):
        raise HTTPException(400, "Only image files are accepted")

    image_data = await file.read()
    if len(image_data) > 10 * 1024 * 1024:
        raise HTTPException(400, "Image too large. Max 10MB.")

    mime_type = file.content_type or "image/jpeg"

    raw_text = None

    # ── Try new google-genai SDK first ────────────────────────────
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=_GEMINI_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=[
                types.Part.from_bytes(data=image_data, mime_type=mime_type),
                ANALYSIS_PROMPT,
            ],
        )
        raw_text = response.text.strip()

    except ImportError:
        # ── Fallback: old google-generativeai SDK ─────────────────
        try:
            import google.generativeai as genai_old
            genai_old.configure(api_key=_GEMINI_KEY)

            # updated model list; older 1.5/2.0 flash variants may be removed from
            # the API and will throw 404. 2.1 is the recommended default for both text
            # and vision tasks.
            model_names = [
                "gemini-2.0-flash",
                "gemini-2.0-flash-exp",
                "gemini-1.5-flash-latest",
                "gemini-1.5-pro-latest",
                "gemini-pro-vision",
            ]
            last_error = None

            for model_name in model_names:
                try:
                    model      = genai_old.GenerativeModel(model_name)
                    image_part = {"mime_type": mime_type, "data": image_data}
                    response   = model.generate_content([ANALYSIS_PROMPT, image_part])
                    raw_text   = response.text.strip()
                    break
                except Exception as e:
                    last_error = e
                    continue

            if raw_text is None:
                raise HTTPException(500, f"All Gemini models failed. Last error: {last_error}")

        except ImportError:
            raise HTTPException(500, "Install google-genai: pip install google-genai")

    except Exception as e:
        raise HTTPException(500, f"Gemini API error: {str(e)}")

    # ── Parse response ────────────────────────────────────────────
    try:
        result = _parse_gemini_response(raw_text)
    except json.JSONDecodeError:
        return {
            "signal":           "NEUTRAL",
            "confidence":       0,
            "analysis":         raw_text,
            "key_observations": [raw_text[:200]],
            "entry":            {"price": None, "type": "N/A", "description": "Could not parse"},
            "targets":          [],
            "stop_loss":        {"price": None, "description": "N/A"},
            "analyzed_at":      datetime.utcnow().isoformat(),
        }

    if result.get("signal") not in ["BUY", "SELL", "NEUTRAL"]:
        result["signal"] = "NEUTRAL"
    if isinstance(result.get("confidence"), (int, float)):
        result["confidence"] = max(0, min(100, int(result["confidence"])))

    result["analyzed_at"] = datetime.utcnow().isoformat()
    return result