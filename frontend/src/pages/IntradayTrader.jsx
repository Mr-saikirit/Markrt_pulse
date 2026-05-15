import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp, TrendingDown, Zap, RefreshCw, Clock,
  Target, Shield, BarChart2, Activity, ChevronDown,
  AlertTriangle, Info, Search
} from 'lucide-react';
import api from '../services/api';

const POPULAR = [
'NIFTY50',
'BANKNIFTY',
'RELIANCE',
'TCS',
'INFY',
'HDFCBANK',
'ICICIBANK',
'SBIN',
'AXISBANK',
'WIPRO'
]
const INTERVALS = [
  { label: '1 Min',  value: '1m' },
  { label: '5 Min',  value: '5m' },
  { label: '15 Min', value: '15m' },
  { label: '30 Min', value: '30m' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => n != null ? Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
const SignalPill = ({ signal }) => {
  const map = { BUY: 'bg-buy-dim text-buy border-buy/30', SELL: 'bg-sell-dim text-sell border-sell/30', NEUTRAL: 'bg-surface text-text-secondary border-border' };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${map[signal] || map.NEUTRAL}`}>
      {signal}
    </span>
  );
};

const IndicatorBadge = ({ label, value, good }) => (
  <div className="bg-bg border border-border rounded-xl p-3 flex flex-col gap-1">
    <span className="text-[10px] text-text-secondary uppercase tracking-wider font-semibold">{label}</span>
    <span className={`text-base font-bold font-mono ${good === true ? 'text-buy' : good === false ? 'text-sell' : 'text-text-primary'}`}>
      {value}
    </span>
  </div>
);

// ── RR Meter ─────────────────────────────────────────────────────────────────
function RRMeter({ rr }) {
  const ratio = parseFloat(String(rr).split(':')[1] || 1);
  const fill  = Math.min(100, (ratio / 4) * 100);
  const color = ratio >= 2 ? '#00d09c' : ratio >= 1.5 ? '#f5a623' : '#eb5b3c';
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold mb-1">
        <span className="text-text-secondary">Risk : Reward</span>
        <span style={{ color }}>{rr}</span>
      </div>
      <div className="w-full h-2 bg-border rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${fill}%`, background: color }} />
      </div>
    </div>
  );
}

// ── Options Card ─────────────────────────────────────────────────────────────
function OptionsCard({ data }) {
  if (!data) return null;
  const isBuy = data.direction === 'BUY';
  const rec   = data.recommended;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Zap size={16} className="text-primary" /> F&O Signal
        </h3>
        <div className={`px-3 py-1 rounded-full text-xs font-bold border
          ${isBuy ? 'bg-buy-dim text-buy border-buy/30' : 'bg-sell-dim text-sell border-sell/30'}`}>
          {data.action}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-bg border border-border rounded-xl p-3">
          <p className="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Spot Price</p>
          <p className="text-lg font-bold font-mono">₹{fmt(data.spot_price)}</p>
        </div>
        <div className="bg-bg border border-border rounded-xl p-3">
          <p className="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Strike</p>
          <p className="text-lg font-bold font-mono">
            {rec === 'CE' ? data.strikes?.ce_strike : rec === 'PE' ? data.strikes?.pe_strike : data.strikes?.atm}
            <span className={`ml-1 text-sm ${rec === 'CE' ? 'text-buy' : rec === 'PE' ? 'text-sell' : 'text-text-secondary'}`}>
              {rec !== 'WAIT' ? rec : ''}
            </span>
          </p>
        </div>
      </div>

      {rec !== 'WAIT' && (
        <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-text-secondary uppercase tracking-wider">Premium Levels</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-[10px] text-text-secondary mb-1">Entry</p>
              <p className="font-mono font-bold text-text-primary">₹{fmt(data.premium?.approx_entry)}</p>
            </div>
            <div>
              <p className="text-[10px] text-buy mb-1">Target</p>
              <p className="font-mono font-bold text-buy">₹{fmt(data.premium?.target)}</p>
            </div>
            <div>
              <p className="text-[10px] text-sell mb-1">Stop Loss</p>
              <p className="font-mono font-bold text-sell">₹{fmt(data.premium?.stop_loss)}</p>
            </div>
          </div>
          <div className="flex justify-between text-xs pt-2 border-t border-border">
            <span className="text-text-secondary">Expiry: <span className="text-text-primary font-semibold">{data.expiry || 'Weekly'}</span></span>
            <span className="text-text-secondary">Lot: <span className="text-text-primary font-semibold">{data.lot_size}</span></span>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 p-3 bg-hold-dim border border-hold/20 rounded-lg">
        <AlertTriangle size={14} className="text-hold mt-0.5 flex-shrink-0" />
        <p className="text-[11px] text-text-secondary leading-relaxed">{data.disclaimer}</p>
      </div>
    </motion.div>
  );
}

// ── Main Signal Card ──────────────────────────────────────────────────────────
function SignalCard({ data, onRefresh, refreshing }) {
  if (!data) return null;
  const isUp = data.signal === 'BUY';
  const ind  = data.indicators || {};

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Hero signal */}
      <div className={`card p-6 relative overflow-hidden border-2
        ${isUp ? 'border-buy/40' : data.signal === 'SELL' ? 'border-sell/40' : 'border-border'}`}>
        <div className={`absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl -mr-16 -mt-16 opacity-20 pointer-events-none
          ${isUp ? 'bg-buy' : data.signal === 'SELL' ? 'bg-sell' : 'bg-hold'}`} />

        <div className="flex items-start justify-between mb-4 relative z-10">
          <div>
            <p className="text-text-secondary text-sm font-semibold uppercase tracking-wider mb-1">
              {data.symbol} · {data.interval} Chart
            </p>
            <div className="flex items-center gap-3">
              <h2 className={`text-5xl font-bold tracking-tight
                ${isUp ? 'text-buy' : data.signal === 'SELL' ? 'text-sell' : 'text-text-secondary'}`}>
                {data.signal}
              </h2>
              <div className="px-3 py-1 rounded-lg bg-surface border border-border text-sm font-bold">
                {data.confidence}% conf.
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-text-secondary text-xs mb-1">LTP</p>
            <p className="text-2xl font-bold font-mono">₹{fmt(data.current_price)}</p>
            <p className={`text-sm font-semibold mt-1 ${data.day_stats?.change >= 0 ? 'text-buy' : 'text-sell'}`}>
              {data.day_stats?.change >= 0 ? '+' : ''}₹{fmt(data.day_stats?.change)} ({data.day_stats?.change_pct}%)
            </p>
          </div>
        </div>

        {/* Entry / SL / Targets */}
        {data.signal !== 'NEUTRAL' && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
            <div className="bg-bg/60 border border-border rounded-xl p-3">
              <p className="text-[10px] text-text-secondary uppercase tracking-wider mb-1 flex items-center gap-1">
                <Activity size={10} /> Entry
              </p>
              <p className="font-mono font-bold text-text-primary">₹{fmt(data.entry)}</p>
            </div>
            <div className="bg-sell/10 border border-sell/20 rounded-xl p-3">
              <p className="text-[10px] text-sell uppercase tracking-wider mb-1 flex items-center gap-1">
                <Shield size={10} /> Stop Loss
              </p>
              <p className="font-mono font-bold text-sell">₹{fmt(data.stop_loss)}</p>
            </div>
            <div className="bg-buy/10 border border-buy/20 rounded-xl p-3">
              <p className="text-[10px] text-buy uppercase tracking-wider mb-1 flex items-center gap-1">
                <Target size={10} /> Target 1
              </p>
              <p className="font-mono font-bold text-buy">₹{fmt(data.target1)}</p>
            </div>
            <div className="bg-buy/5 border border-buy/10 rounded-xl p-3">
              <p className="text-[10px] text-buy/60 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Target size={10} /> Target 2
              </p>
              <p className="font-mono font-bold text-buy/80">₹{fmt(data.target2)}</p>
            </div>
          </div>
        )}

        {/* RR Meter */}
        {data.rr_ratio > 0 && (
          <div className="mt-4 relative z-10">
            <RRMeter rr={`1:${data.rr_ratio}`} />
          </div>
        )}
      </div>

      {/* Indicators grid */}
      <div className="card p-4">
        <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">Live Indicators</p>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
          <IndicatorBadge label="RSI" value={ind.rsi?.toFixed(1)} good={ind.rsi < 30 ? true : ind.rsi > 70 ? false : null} />
          <IndicatorBadge label="VWAP" value={`₹${fmt(ind.vwap)}`} good={data.current_price > ind.vwap ? true : false} />
          <IndicatorBadge label="EMA 9" value={`₹${fmt(ind.ema9)}`} good={ind.ema9 > ind.ema21 ? true : false} />
          <IndicatorBadge label="EMA 21" value={`₹${fmt(ind.ema21)}`} good={null} />
          <IndicatorBadge label="MACD" value={ind.macd_hist?.toFixed(3)} good={ind.macd_hist > 0 ? true : false} />
          <IndicatorBadge label="S.Trend" value={ind.supertrend_dir === 1 ? 'Bull' : ind.supertrend_dir === -1 ? 'Bear' : '—'}
            good={ind.supertrend_dir === 1 ? true : ind.supertrend_dir === -1 ? false : null} />
        </div>
      </div>

      {/* Day stats */}
      <div className="card p-4 grid grid-cols-4 gap-3 text-center">
        {[
          { label: 'Open', val: data.day_stats?.open },
          { label: 'High', val: data.day_stats?.high },
          { label: 'Low',  val: data.day_stats?.low  },
          { label: 'VWAP', val: ind.vwap              },
        ].map(({ label, val }) => (
          <div key={label}>
            <p className="text-[10px] text-text-secondary uppercase tracking-wider mb-1">{label}</p>
            <p className="font-mono font-semibold text-sm">₹{fmt(val)}</p>
          </div>
        ))}
      </div>

      {/* Signal reasons */}
      <div className="card p-4 space-y-2">
        <p className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">Why This Signal</p>
        {data.reasons?.map((r, i) => (
          <div key={i} className="flex items-start gap-2 text-sm py-1 border-b border-border/40 last:border-0">
            <span className="mt-0.5">{r.startsWith('🟢') ? '🟢' : r.startsWith('🔴') ? '🔴' : r.startsWith('⚡') ? '⚡' : '⚪'}</span>
            <span className="text-text-secondary">{r.replace(/^(🟢|🔴|⚡|⚪)\s*/, '')}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function IntradayTrader() {
  const [symbol, setSymbol]         = useState('NIFTY50');
  const [inputVal, setInputVal]     = useState('NIFTY50');
  const [interval, setInterval]     = useState('5m');
  const [loading, setLoading]       = useState(false);
  const [optLoading, setOptLoading] = useState(false);
  const [signal, setSignal]         = useState(null);
  const [options, setOptions]       = useState(null);
  const [error, setError]           = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const timerRef = useRef(null);

  const fetchSignal = useCallback(async (sym, intv) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/intraday/${sym}`, { params: { interval: intv } });
      setSignal(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || `Could not fetch signal for ${sym}`);
      setSignal(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOptions = useCallback(async (sym) => {
    setOptLoading(true);
    try {
      const res = await api.get(`/intraday/${sym}/options`);
      setOptions(res.data);
    } catch (e) {
      setOptions(null);
    } finally {
      setOptLoading(false);
    }
  }, []);

  const handleSearch = () => {
    const sym = inputVal.trim().toUpperCase();
    if (!sym) return;
    setSymbol(sym);
    fetchSignal(sym, interval);
    if (showOptions) fetchOptions(sym);
  };

  const handleIntervalChange = (v) => {
    setInterval(v);
    fetchSignal(symbol, v);
  };

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(() => fetchSignal(symbol, interval), 30000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [autoRefresh, symbol, interval, fetchSignal]);

  // Initial load
  useEffect(() => { fetchSignal('NIFTY50', '5m'); }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Zap size={28} className="text-primary" /> Intraday Trader
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            Real-time BUY/SELL signals with entry, target & stop loss
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Auto refresh toggle */}
          <button onClick={() => setAutoRefresh(p => !p)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all
              ${autoRefresh ? 'bg-primary text-black border-primary' : 'bg-surface border-border text-text-secondary hover:border-primary'}`}>
            <RefreshCw size={14} className={autoRefresh ? 'animate-spin' : ''} />
            {autoRefresh ? 'Live' : 'Auto'}
          </button>
        </div>
      </div>

      {/* Search + interval selector */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="flex flex-1 gap-2">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              className="w-full bg-bg border border-border rounded-xl pl-9 pr-4 py-3 font-mono font-bold uppercase text-sm focus:outline-none focus:border-primary transition-all"
              value={inputVal}
              onChange={e => setInputVal(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="SYMBOL (e.g. TCS, RELIANCE)"
            />
          </div>
          <button onClick={handleSearch} disabled={loading}
            className="btn-primary px-6 py-3 flex items-center gap-2">
            {loading ? <RefreshCw size={16} className="animate-spin" /> : <Activity size={16} />}
            Analyse
          </button>
        </div>

        {/* Interval tabs */}
        <div className="flex gap-1 bg-bg border border-border rounded-xl p-1">
          {INTERVALS.map(iv => (
            <button key={iv.value} onClick={() => handleIntervalChange(iv.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                ${interval === iv.value ? 'bg-primary text-black' : 'text-text-secondary hover:text-text-primary'}`}>
              {iv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Popular symbols */}
      <div className="flex gap-2 flex-wrap">
        {POPULAR.map(s => (
          <button key={s} onClick={() => { setInputVal(s); setSymbol(s); fetchSignal(s, interval); if (showOptions) fetchOptions(s); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all
              ${symbol === s ? 'bg-primary text-black border-primary' : 'bg-surface border-border text-text-secondary hover:border-primary/50'}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="card p-4 flex items-center gap-3 border-sell/30 bg-sell-dim">
          <AlertTriangle size={18} className="text-sell" />
          <p className="text-sell text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-32 animate-pulse bg-surface-hover" />
          ))}
        </div>
      )}

      {/* Results */}
      {!loading && signal && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <SignalCard data={signal} />
          </div>
          <div className="space-y-4">
            {/* F&O toggle */}
            <button
              onClick={() => { setShowOptions(p => { if (!p) fetchOptions(symbol); return !p; }); }}
              className="w-full card p-4 flex items-center justify-between hover:border-primary/50 transition-colors">
              <span className="font-bold flex items-center gap-2 text-sm">
                <Zap size={16} className="text-primary" /> Options Signal (F&O)
              </span>
              <ChevronDown size={18} className={`text-text-secondary transition-transform ${showOptions ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showOptions && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  {optLoading ? (
                    <div className="card h-48 animate-pulse bg-surface-hover" />
                  ) : (
                    <OptionsCard data={options} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Info card */}
            <div className="card p-4 space-y-3">
              <p className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                <Info size={12} /> How Signals Work
              </p>
              {[
                ['EMA Cross', '9 & 21 period crossover'],
                ['VWAP',      'Price vs intraday avg'],
                ['RSI',       'Momentum oscillator'],
                ['MACD',      'Histogram momentum'],
                ['Supertrend','Trend direction filter'],
                ['Volume',    'Surge confirmation'],
              ].map(([name, desc]) => (
                <div key={name} className="flex justify-between text-xs">
                  <span className="text-text-primary font-semibold">{name}</span>
                  <span className="text-text-secondary">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}