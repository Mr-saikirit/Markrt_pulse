import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BrainCircuit, Search, RefreshCw, TrendingUp, TrendingDown,
  Target, Shield, Activity, Info, AlertTriangle, CheckCircle,
  BarChart2, Zap, Cpu
} from 'lucide-react';
import api from '../services/api';

const POPULAR = ['NIFTY50', 'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'BHARTIARTL', 'AXISBANK', 'WIPRO'];

const fmt = (n) => n != null
  ? Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  : '—';

// ── Probability Gauge ─────────────────────────────────────────
function ProbGauge({ probUp, signal }) {
  const pct    = Math.max(0, Math.min(100, probUp));
  const color  = pct >= 60 ? '#00d09c' : pct <= 40 ? '#eb5b3c' : '#f5a623';
  const angle  = (pct / 100) * 180 - 90; // -90 to +90 degrees

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-28 overflow-hidden">
        {/* Gauge background arc */}
        <svg viewBox="0 0 200 110" className="w-full h-full">
          {/* Background */}
          <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--color-border-tertiary)" strokeWidth="16" strokeLinecap="round"/>
          {/* Colored fill */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${pct * 2.51} 251`}
            style={{ transition: 'stroke-dasharray 1s ease' }}
          />
          {/* Needle */}
          <line
            x1="100" y1="100"
            x2={100 + 65 * Math.cos((angle - 90) * Math.PI / 180)}
            y2={100 + 65 * Math.sin((angle - 90) * Math.PI / 180)}
            stroke={color} strokeWidth="3" strokeLinecap="round"
            style={{ transition: 'all 1s ease' }}
          />
          <circle cx="100" cy="100" r="6" fill={color}/>
          {/* Labels */}
          <text x="16"  y="110" fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle">0</text>
          <text x="100" y="16"  fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle">50</text>
          <text x="184" y="110" fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle">100</text>
        </svg>
      </div>
      <div className="text-center -mt-2">
        <p className="text-4xl font-bold font-mono" style={{ color }}>{pct}%</p>
        <p className="text-xs text-text-secondary mt-1">Probability UP</p>
      </div>
    </div>
  );
}

// ── Confidence Bar ────────────────────────────────────────────
function ConfBar({ value, label, color }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-text-secondary font-medium">{label}</span>
        <span className="font-mono font-bold" style={{ color }}>{value}%</span>
      </div>
      <div className="w-full h-2.5 bg-border rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
    </div>
  );
}

// ── Model breakdown card ──────────────────────────────────────
function ModelCard({ label, prob, icon: Icon, color }) {
  if (prob == null) return null;
  return (
    <div className="bg-bg border border-border rounded-xl p-4 flex items-center gap-4">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: color + '20' }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div className="flex-1">
        <p className="text-xs text-text-secondary font-semibold">{label}</p>
        <p className="font-mono font-bold text-lg">{prob}% UP</p>
      </div>
      <div className="w-16 h-2 bg-border rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${prob}%`, background: color }} />
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function MLPredictor() {
  const [inputVal, setInputVal]   = useState('RELIANCE');
  const [symbol, setSymbol]       = useState('');
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState('');
  const [modelsReady, setModelsReady] = useState(null);

  // Check model status on mount
  useEffect(() => {
    api.get('/ml/status').then(r => setModelsReady(r.data.models_trained)).catch(() => setModelsReady(false));
  }, []);

  const fetchPrediction = useCallback(async (sym) => {
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await api.get(`/ml/predict/${sym}`);
      setResult(res.data);
      setSymbol(sym);
    } catch (e) {
      setError(e.response?.data?.detail || `Could not get prediction for ${sym}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = () => {
    const s = inputVal.trim().toUpperCase();
    if (s) fetchPrediction(s);
  };

  const sigColor = (s) => s === 'BUY' ? '#00d09c' : s === 'SELL' ? '#eb5b3c' : '#f5a623';
  const sigBg    = (s) => s === 'BUY' ? 'border-buy/30 bg-buy/5' : s === 'SELL' ? 'border-sell/30 bg-sell/5' : 'border-hold/30 bg-hold/5';

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <BrainCircuit size={28} className="text-primary" /> ML Predictor
        </h1>
        <p className="text-text-secondary text-sm mt-1">
          Hybrid XGBoost + LSTM deep learning — probability-based predictions, not just BUY/SELL signals
        </p>
      </div>

      {/* Models not trained warning */}
      {modelsReady === false && (
        <div className="card p-4 flex items-start gap-3 border-hold/30 bg-hold/5">
          <AlertTriangle size={18} className="text-hold flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-hold text-sm">Models not trained yet</p>
            <p className="text-text-secondary text-xs mt-1">
              Run this command first: &nbsp;
              <code className="bg-bg border border-border px-2 py-0.5 rounded font-mono text-xs">
                python train_models.py
              </code>
            </p>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            className="w-full bg-bg border border-border rounded-xl pl-9 pr-4 py-3 font-mono font-bold uppercase text-sm focus:outline-none focus:border-primary transition-all"
            value={inputVal}
            onChange={e => setInputVal(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Enter NSE symbol (e.g. RELIANCE)"
          />
        </div>
        <button onClick={handleSearch} disabled={loading || modelsReady === false}
          className="btn-primary px-6 py-3 flex items-center gap-2 disabled:opacity-50">
          {loading ? <RefreshCw size={16} className="animate-spin" /> : <BrainCircuit size={16} />}
          Predict
        </button>
      </div>

      {/* Popular symbols */}
      <div className="flex gap-2 flex-wrap">
        {POPULAR.map(s => (
          <button key={s}
            onClick={() => { setInputVal(s); fetchPrediction(s); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all
              ${symbol === s ? 'bg-primary text-black border-primary' : 'bg-surface border-border text-text-secondary hover:border-primary/50'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="card p-4 flex items-center gap-3 border-sell/30 bg-sell/5">
          <AlertTriangle size={18} className="text-sell" />
          <p className="text-sell text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card p-12 flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
            <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
          <div className="text-center">
            <p className="font-semibold text-primary animate-pulse">Running ML Models...</p>
            <p className="text-sm text-text-secondary mt-1">XGBoost + LSTM analysing 2 years of data</p>
          </div>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

          {/* Main signal card */}
          <div className={`card p-6 border-2 ${sigBg(result.signal)}`} style={{ borderColor: sigColor(result.signal) + '40' }}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">

              {/* Signal + symbol */}
              <div>
                <p className="text-text-secondary text-sm font-semibold uppercase tracking-wider mb-1">{result.symbol}</p>
                <h2 className="text-5xl font-bold tracking-tight" style={{ color: sigColor(result.signal) }}>
                  {result.signal}
                </h2>
                <p className="text-text-secondary text-sm mt-2">{result.model_used}</p>
                <div className="mt-3">
                  <ConfBar value={result.confidence} label="Confidence" color={sigColor(result.signal)} />
                </div>
              </div>

              {/* Gauge */}
              <div className="flex justify-center">
                <ProbGauge probUp={result.probability.up} signal={result.signal} />
              </div>

              {/* Price + levels */}
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-text-secondary mb-1">Current Price</p>
                  <p className="text-2xl font-bold font-mono">₹{fmt(result.current_price)}</p>
                  <p className={`text-sm font-semibold ${result.price_change >= 0 ? 'text-buy' : 'text-sell'}`}>
                    {result.price_change >= 0 ? '+' : ''}₹{fmt(result.price_change)} ({result.price_change_pct}%)
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-buy/10 border border-buy/20 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-buy uppercase tracking-wider mb-1">Target</p>
                    <p className="font-mono font-bold text-buy text-sm">₹{fmt(result.target)}</p>
                  </div>
                  <div className="bg-sell/10 border border-sell/20 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-sell uppercase tracking-wider mb-1">Stop Loss</p>
                    <p className="font-mono font-bold text-sell text-sm">₹{fmt(result.stop_loss)}</p>
                  </div>
                </div>
                <div className="flex justify-between text-xs p-2 bg-bg border border-border rounded-xl">
                  <span className="text-text-secondary">Risk:Reward</span>
                  <span className="font-mono font-bold text-primary">1:{result.risk_reward}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Model breakdown */}
          <div className="card p-5 space-y-3">
            <p className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
              <Cpu size={12} /> Model Breakdown
            </p>
            <ModelCard label="XGBoost (Gradient Boosting)" prob={result.xgb_prob_up}   icon={BarChart2} color="#00d4ff" />
            <ModelCard label="LSTM (Deep Learning)"        prob={result.lstm_prob_up}   icon={BrainCircuit} color="#a855f7" />
            {result.lstm_prob_up != null && (
              <div className="bg-bg border border-border rounded-xl p-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Zap size={14} className="text-primary" />
                  <span className="text-sm font-semibold">Hybrid Ensemble (45% XGB + 55% LSTM)</span>
                </div>
                <span className="font-mono font-bold text-primary">{result.probability.up}% UP</span>
              </div>
            )}
          </div>

          {/* Indicators */}
          <div className="card p-5">
            <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-4">Technical Indicators</p>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { label: 'RSI',        val: result.indicators.rsi?.toFixed(1),           good: result.indicators.rsi < 30 ? true : result.indicators.rsi > 70 ? false : null },
                { label: 'MACD Hist',  val: result.indicators.macd_hist?.toFixed(3),      good: result.indicators.macd_hist > 0 },
                { label: 'MA50',       val: `₹${fmt(result.indicators.ma50)}`,            good: result.current_price > result.indicators.ma50 },
                { label: 'MA200',      val: `₹${fmt(result.indicators.ma200)}`,           good: result.current_price > result.indicators.ma200 },
                { label: 'BB Pos',     val: (result.indicators.bb_pos * 100)?.toFixed(0) + '%', good: null },
                { label: 'Vol Ratio',  val: result.indicators.vol_ratio?.toFixed(2) + 'x',     good: result.indicators.vol_ratio > 1.5 },
              ].map(({ label, val, good }) => (
                <div key={label} className="bg-bg border border-border rounded-xl p-3">
                  <p className="text-[10px] text-text-secondary uppercase tracking-wider mb-1">{label}</p>
                  <p className={`font-mono font-bold text-sm ${good === true ? 'text-buy' : good === false ? 'text-sell' : 'text-text-primary'}`}>
                    {val}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Reasons */}
          <div className="card p-5 space-y-2">
            <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">Why This Prediction</p>
            {result.reasons.map((r, i) => (
              <div key={i} className="flex items-start gap-2 text-sm py-2 border-b border-border/40 last:border-0">
                <CheckCircle size={14} className="text-primary flex-shrink-0 mt-0.5" />
                <span className="text-text-secondary leading-relaxed">{r}</span>
              </div>
            ))}
          </div>

          {/* Disclaimer */}
          <div className="card p-4 flex items-start gap-3 border-hold/20 bg-hold/5">
            <Info size={16} className="text-hold flex-shrink-0 mt-0.5" />
            <p className="text-xs text-text-secondary leading-relaxed">
              ML predictions are based on historical patterns and may not reflect future results.
              This is for educational purposes only — not financial advice. Always do your own research.
            </p>
          </div>
        </motion.div>
      )}

      {/* Empty state */}
      {!result && !loading && !error && (
        <div className="card p-16 flex flex-col items-center text-center text-text-secondary">
          <BrainCircuit size={48} className="opacity-20 mb-4" />
          <p className="font-semibold">Enter a stock symbol and click Predict</p>
          <p className="text-sm mt-2 opacity-60">The hybrid model will give you probability % instead of just BUY/SELL</p>
        </div>
      )}
    </div>
  );
}