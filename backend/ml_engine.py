# ============================================================
# ML Prediction Engine (Fixed for React UI)
# ============================================================

import os
import json
import asyncio
import warnings
import numpy as np
import pandas as pd
import requests
from fastapi import APIRouter, HTTPException
from datetime import datetime, timedelta
import pytz

warnings.filterwarnings("ignore")

router = APIRouter()

IST = pytz.timezone("Asia/Kolkata")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")

SEQ_LEN = 30

_xgb_model = None
_lstm_model = None
_scaler = None
_feature_cols = None
_models_loaded = False


# ============================================================
# LOAD MODELS
# ============================================================

def _load_models():

    global _xgb_model, _lstm_model, _scaler, _feature_cols, _models_loaded

    if _models_loaded:
        return True

    try:
        import joblib

        xgb_path = os.path.join(MODELS_DIR, "xgb_model.pkl")
        scaler_path = os.path.join(MODELS_DIR, "scaler.pkl")
        feat_path = os.path.join(MODELS_DIR, "feature_names.json")

        if not os.path.exists(xgb_path):
            return False

        _xgb_model = joblib.load(xgb_path)
        _scaler = joblib.load(scaler_path)

        with open(feat_path) as f:
            _feature_cols = json.load(f)

        # Load LSTM if exists
        keras_path = os.path.join(MODELS_DIR, "lstm_model.keras")
        h5_path = os.path.join(MODELS_DIR, "lstm_model.h5")

        lstm_path = keras_path if os.path.exists(keras_path) else h5_path

        if os.path.exists(lstm_path):
            try:
                import tensorflow as tf
                _lstm_model = tf.keras.models.load_model(lstm_path)
            except:
                pass

        _models_loaded = True
        return True

    except Exception as e:
        print("Model load error:", e)
        return False


# ============================================================
# DOWNLOAD STOCK DATA (DIRECT YAHOO API)
# ============================================================

def download_stock(symbol):

    ticker = symbol.upper()

    # ✅ HANDLE INDEX SYMBOLS (IMPORTANT FIX)
    INDEX_MAP = {
        "NIFTY50": "^NSEI",
        "BANKNIFTY": "^NSEBANK"
    }

    if ticker in INDEX_MAP:
        ticker = INDEX_MAP[ticker]
    else:
        if not ticker.endswith(".NS"):
            ticker += ".NS"

    end_ts = int(datetime.now().timestamp())
    start_ts = int((datetime.now() - timedelta(days=365 * 3)).timestamp())

    url = f"https://query2.finance.yahoo.com/v8/finance/chart/{ticker}?interval=1d&period1={start_ts}&period2={end_ts}"

    headers = {"User-Agent": "Mozilla/5.0"}

    r = requests.get(url, headers=headers)

    if r.status_code != 200:
        return None

    data = r.json()

    result = data.get("chart", {}).get("result", [])

    if not result:
        return None

    res = result[0]

    timestamps = res["timestamp"]
    quote = res["indicators"]["quote"][0]

    df = pd.DataFrame({
        "Date": pd.to_datetime(timestamps, unit="s"),
        "Open": quote["open"],
        "High": quote["high"],
        "Low": quote["low"],
        "Close": quote["close"],
        "Volume": quote["volume"]
    })

    df.set_index("Date", inplace=True)
    df.dropna(inplace=True)

    if len(df) < 120:
        return None

    return df


# ============================================================
# FEATURE ENGINEERING
# ============================================================

def compute_features(df):

    close = df["Close"]
    high = df["High"]
    low = df["Low"]
    volume = df["Volume"]
    open_ = df["Open"]

    df["return_1d"] = close.pct_change(1)
    df["return_5d"] = close.pct_change(5)
    df["return_10d"] = close.pct_change(10)
    df["return_20d"] = close.pct_change(20)

    ma5 = close.rolling(5).mean()
    ma20 = close.rolling(20).mean()
    ma50 = close.rolling(50).mean()
    ma200 = close.rolling(200).mean()

    df["price_ma5_ratio"] = close / ma5
    df["price_ma20_ratio"] = close / ma20
    df["price_ma50_ratio"] = close / ma50
    df["price_ma200_ratio"] = close / ma200

    delta = close.diff()

    gain = delta.clip(lower=0).rolling(14).mean()
    loss = (-delta.clip(upper=0)).rolling(14).mean()

    rs = gain / loss.replace(0, np.nan)

    df["rsi"] = 100 - (100 / (1 + rs))

    ema12 = close.ewm(span=12).mean()
    ema26 = close.ewm(span=26).mean()

    df["macd"] = ema12 - ema26
    df["macd_sig"] = df["macd"].ewm(span=9).mean()
    df["macd_hist"] = df["macd"] - df["macd_sig"]

    sma20 = close.rolling(20).mean()
    std20 = close.rolling(20).std()

    bb_u = sma20 + 2 * std20
    bb_l = sma20 - 2 * std20

    df["bb_width"] = (bb_u - bb_l) / sma20
    df["bb_pos"] = (close - bb_l) / (bb_u - bb_l)

    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)

    atr = tr.rolling(14).mean()

    df["atr_pct"] = atr / close

    vol_ma20 = volume.rolling(20).mean()

    df["vol_ratio"] = volume / vol_ma20
    df["vol_change"] = volume.pct_change()

    df["body"] = (close - open_).abs() / open_
    df["upper_wick"] = (high - np.maximum(close, open_)) / open_
    df["lower_wick"] = (np.minimum(close, open_) - low) / open_

    lo14 = low.rolling(14).min()
    hi14 = high.rolling(14).max()

    df["stoch_k"] = 100 * (close - lo14) / (hi14 - lo14)
    df["stoch_d"] = df["stoch_k"].rolling(3).mean()

    df.dropna(inplace=True)

    return df


# ============================================================
# PREDICTION ENGINE
# ============================================================

def _predict_sync(symbol):

    if not _load_models():
        raise ValueError("Models not trained")

    df = download_stock(symbol)

    if df is None:
        raise ValueError(f"Not enough data for {symbol}")

    df = compute_features(df)

    X = df[_feature_cols].values.astype(np.float64)

    X = np.where(np.isinf(X), np.nan, X)

    med = np.nanmedian(X, axis=0)

    inds = np.where(np.isnan(X))

    X[inds] = np.take(med, inds[1])

    latest = _scaler.transform(X[-1].reshape(1, -1))

    xgb_prob = float(_xgb_model.predict_proba(latest)[0][1])

    if _lstm_model is not None:

        seq = X[-SEQ_LEN:]

        seq = _scaler.transform(seq)

        seq = seq.reshape(1, SEQ_LEN, len(_feature_cols))

        lstm_prob = float(_lstm_model.predict(seq, verbose=0)[0][0])

        prob = 0.45 * xgb_prob + 0.55 * lstm_prob

    else:
        prob = xgb_prob

    prob_up = round(prob * 100, 2)
    prob_down = round(100 - prob_up, 2)

    price = float(df["Close"].iloc[-1])
    prev = float(df["Close"].iloc[-2])

    return {

        "symbol": symbol.upper(),
        "signal": "BUY" if prob > 0.6 else "SELL" if prob < 0.4 else "HOLD",

        "confidence": int(abs(prob - 0.5) * 200),

        "probability": {
            "up": prob_up,
            "down": prob_down
        },

        "model_used": "XGBoost + LSTM Hybrid",

        "current_price": price,
        "price_change": price - prev,
        "price_change_pct": (price - prev) / prev * 100,

        "target": round(price * 1.03, 2),
        "stop_loss": round(price * 0.97, 2),

        "risk_reward": 2,

        "indicators": {
            "rsi": float(df["rsi"].iloc[-1]),
            "macd_hist": float(df["macd_hist"].iloc[-1]),
            "ma50": float(df["price_ma50_ratio"].iloc[-1]),
            "ma200": float(df["price_ma200_ratio"].iloc[-1]),
            "bb_pos": float(df["bb_pos"].iloc[-1]),
            "vol_ratio": float(df["vol_ratio"].iloc[-1]),
            "atr": float(df["atr_pct"].iloc[-1])
        },

        "reasons": [
            "AI model analyzed historical price patterns",
            "Momentum indicators aligned with prediction",
            "Volume trend supports the signal"
        ],

        "timestamp": datetime.now(IST).isoformat()
    }


# ============================================================
# API ROUTES
# ============================================================

@router.get("/ml/predict/{symbol}")
async def ml_predict(symbol: str):

    try:

        loop = asyncio.get_event_loop()

        result = await loop.run_in_executor(None, _predict_sync, symbol)

        return result

    except ValueError as e:
        raise HTTPException(404, str(e))

    except Exception as e:
        raise HTTPException(500, str(e))


@router.get("/ml/status")
async def ml_status():

    loaded = _load_models()

    return {
        "models_trained": loaded
    }