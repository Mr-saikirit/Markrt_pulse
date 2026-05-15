import { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, Image as ImageIcon, Loader2, AlertCircle,
  CheckCircle, TrendingUp, TrendingDown, Target,
  Shield, Activity, Zap, Download, RefreshCw
} from 'lucide-react';
import { stockAPI } from '../services/api';

// ── Canvas overlay: draws Buy/Sell annotations ON the chart image ─────────────
function drawOverlay(canvas, img, result) {
  if (!canvas || !img || !result) return;

  const ctx = canvas.getContext('2d');
  canvas.width  = img.naturalWidth  || img.width;
  canvas.height = img.naturalHeight || img.height;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const W = canvas.width;
  const H = canvas.height;
  const isBuy = result.signal === 'BUY';

  // We draw price lines as horizontal bands at approximate chart positions
  // Since we don't know the chart's price axis, we draw as overlays
  // at top/bottom/middle regions with labels

  const entry   = result.entry?.price;
  const sl      = result.stop_loss?.price;
  const t1      = result.targets?.[0]?.price;
  const t2      = result.targets?.[1]?.price;

  // Helper: draw a horizontal label bar
  const drawBar = (label, price, color, yFraction, alpha = 0.85) => {
    const y = H * yFraction;
    const barH = Math.max(28, H * 0.04);

    // Dashed line across full width
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = color;
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    ctx.restore();

    // Label pill on left
    const text    = price ? `${label}: ₹${Number(price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : label;
    const fontSize = Math.max(11, Math.min(14, W * 0.018));
    ctx.font      = `bold ${fontSize}px Poppins, sans-serif`;
    const tw      = ctx.measureText(text).width;
    const padX    = 10, padY = 6;
    const rx      = 8, rw = tw + padX * 2, rh = fontSize + padY * 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle   = color;
    ctx.beginPath();
    ctx.roundRect(8, y - rh / 2, rw, rh, rx);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 1;
    ctx.fillText(text, 8 + padX, y + fontSize / 2 - 2);
    ctx.restore();
  };

  // Arrow for signal
  const drawArrow = (xFrac, yFrac, pointing, color) => {
    const x   = W * xFrac;
    const y   = H * yFrac;
    const sz  = Math.max(20, W * 0.04);

    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle   = color;
    ctx.beginPath();
    if (pointing === 'up') {
      ctx.moveTo(x, y - sz);
      ctx.lineTo(x + sz * 0.6, y);
      ctx.lineTo(x - sz * 0.6, y);
    } else {
      ctx.moveTo(x, y + sz);
      ctx.lineTo(x + sz * 0.6, y);
      ctx.lineTo(x - sz * 0.6, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Signal banner at top
  const bannerH = Math.max(36, H * 0.06);
  const sigColor = isBuy ? '#00d09c' : result.signal === 'SELL' ? '#eb5b3c' : '#f5a623';
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle   = sigColor;
  ctx.fillRect(0, 0, W, bannerH);
  ctx.globalAlpha = 1;
  ctx.fillStyle   = '#fff';
  const bFontSize = Math.max(13, bannerH * 0.45);
  ctx.font        = `bold ${bFontSize}px Poppins, sans-serif`;
  ctx.textBaseline = 'middle';
  const signalText = `${result.signal}  |  ${result.confidence}% Confidence  |  ${result.pattern_detected || ''}`;
  ctx.fillText(signalText, 12, bannerH / 2);
  ctx.restore();

  // Draw price levels if available — stacked in chart area
  if (result.signal !== 'NEUTRAL') {
    // Layout: T2(top) > T1 > Entry(mid) > SL(bottom) for BUY
    //         SL(top) > Entry > T1 > T2(bottom) for SELL
    if (isBuy) {
      if (t2)    drawBar('T2',    t2,    '#00d09c', 0.22);
      if (t1)    drawBar('T1',    t1,    '#00b88a', 0.38);
      if (entry) drawBar('Entry', entry, '#f5a623', 0.56);
      if (sl)    drawBar('SL',    sl,    '#eb5b3c', 0.75);
      drawArrow(0.5, 0.62, 'up', '#00d09c');
    } else {
      if (sl)    drawBar('SL',    sl,    '#eb5b3c', 0.22);
      if (entry) drawBar('Entry', entry, '#f5a623', 0.38);
      if (t1)    drawBar('T1',    t1,    '#00b88a', 0.56);
      if (t2)    drawBar('T2',    t2,    '#00d09c', 0.72);
      drawArrow(0.5, 0.44, 'down', '#eb5b3c');
    }
  }

  // Support / Resistance subtle lines
  result.support_levels?.slice(0, 2).forEach((lvl, i) => {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#00d09c';
    ctx.lineWidth   = 1;
    ctx.setLineDash([3, 6]);
    const y = H * (0.82 + i * 0.05);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.restore();
  });
  result.resistance_levels?.slice(0, 2).forEach((lvl, i) => {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#eb5b3c';
    ctx.lineWidth   = 1;
    ctx.setLineDash([3, 6]);
    const y = H * (0.12 + i * 0.05);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.restore();
  });

  // Footer bar with key info
  const footH = Math.max(28, H * 0.05);
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle   = '#0d0d1a';
  ctx.fillRect(0, H - footH, W, footH);
  ctx.globalAlpha = 1;
  ctx.fillStyle   = 'rgba(255,255,255,0.6)';
  const fSize     = Math.max(10, footH * 0.38);
  ctx.font        = `${fSize}px Poppins, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`MarketPulse AI Chart Analysis  ·  ${new Date().toLocaleString('en-IN')}`, 10, H - footH / 2);
  ctx.restore();
}

// ── Signal section helpers ────────────────────────────────────────────────────
const sigColor = (s) => s === 'BUY' ? 'text-buy bg-buy-dim border-buy/20' : s === 'SELL' ? 'text-sell bg-sell-dim border-sell/20' : 'text-hold bg-hold-dim border-hold/20';

function PriceRow({ label, value, color }) {
  if (!value) return null;
  return (
    <div className={`flex justify-between items-center p-3 rounded-xl border ${color}`}>
      <span className="text-sm font-semibold">{label}</span>
      <span className="font-mono font-bold text-lg">
        ₹{Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
      </span>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ChartScanner() {
  const [file, setFile]         = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState(null);
  const [error, setError]       = useState('');
  const [overlayDone, setOverlayDone] = useState(false);

  const canvasRef  = useRef(null);
  const imgRef     = useRef(null);

  const onDrop = useCallback(accepted => {
    if (!accepted.length) return;
    const f = accepted[0];
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResult(null); setError(''); setOverlayDone(false);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
  });

  // Draw overlay whenever result arrives
  useEffect(() => {
    if (!result || !imgRef.current) return;
    const img = imgRef.current;
    const doIt = () => { drawOverlay(canvasRef.current, img, result); setOverlayDone(true); };
    if (img.complete) doIt();
    else img.onload = doIt;
  }, [result]);

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true); setError(''); setResult(null); setOverlayDone(false);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await stockAPI.analyzeChart(fd);
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const a = document.createElement('a');
    a.href     = canvasRef.current.toDataURL('image/png');
    a.download = `marketpulse_analysis_${Date.now()}.png`;
    a.click();
  };

  const handleClear = () => {
    setFile(null); setPreviewUrl(''); setResult(null); setError(''); setOverlayDone(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Zap size={28} className="text-primary" /> AI Chart Scanner
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Upload any stock chart screenshot → AI detects patterns, marks BUY/SELL with entry, target &amp; stop loss drawn on the chart
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left — Upload + annotated chart */}
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <ImageIcon size={18} className="text-primary" />
              <h2 className="font-bold">Chart Image</h2>
              {overlayDone && (
                <span className="ml-auto text-xs text-buy font-semibold flex items-center gap-1">
                  <CheckCircle size={12} /> Annotated
                </span>
              )}
            </div>
            <div className="p-5">
              {!file ? (
                <div {...getRootProps()}
                  className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center text-center cursor-pointer transition-all
                    ${isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-surface'}`}>
                  <input {...getInputProps()} />
                  <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center mb-4">
                    <Upload size={28} className={isDragActive ? 'text-primary' : 'text-text-secondary'} />
                  </div>
                  <h3 className="font-bold text-lg mb-1">Drop your chart here</h3>
                  <p className="text-text-secondary text-sm mb-3">or click to browse</p>
                  <p className="text-xs text-text-secondary font-mono bg-bg px-3 py-1 rounded-full border border-border">
                    JPG · PNG · WEBP · max 10MB
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Show canvas overlay if ready, else original image */}
                  <div className="relative rounded-xl overflow-hidden border border-border bg-bg">
                    {/* Hidden original img for canvas drawing reference */}
                    <img ref={imgRef} src={previewUrl} alt="original"
                      className="hidden absolute" crossOrigin="anonymous" />
                    {overlayDone ? (
                      <canvas ref={canvasRef} className="w-full h-auto block" />
                    ) : (
                      <>
                        <canvas ref={canvasRef} className="hidden" />
                        <img src={previewUrl} alt="chart" className="w-full h-auto max-h-[400px] object-contain" />
                      </>
                    )}
                    {loading && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-3 backdrop-blur-sm">
                        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                        <p className="text-primary font-semibold animate-pulse text-sm">AI Scanning Chart...</p>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-3">
                    {!result ? (
                      <button onClick={handleAnalyze} disabled={loading}
                        className="flex-1 btn-primary py-3 flex items-center justify-center gap-2 text-sm font-bold">
                        {loading ? <><Loader2 size={16} className="animate-spin" /> Scanning...</> : <><Activity size={16} /> Analyse Chart</>}
                      </button>
                    ) : (
                      <>
                        <button onClick={handleDownload}
                          className="flex-1 btn-primary py-3 flex items-center justify-center gap-2 text-sm font-bold">
                          <Download size={16} /> Download
                        </button>
                        <button onClick={handleAnalyze} disabled={loading}
                          className="btn-secondary py-3 px-4 flex items-center gap-2 text-sm">
                          <RefreshCw size={14} /> Re-scan
                        </button>
                      </>
                    )}
                    <button onClick={handleClear} className="btn-secondary py-3 px-4 text-sm">Clear</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="card p-4 flex items-start gap-3 border-sell/30 bg-sell-dim">
              <AlertCircle size={18} className="text-sell flex-shrink-0 mt-0.5" />
              <p className="text-sell text-sm font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Right — Analysis Results */}
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <TrendingUp size={18} className="text-primary" />
              <h2 className="font-bold">AI Analysis</h2>
            </div>
            <div className="p-5">
              {!result && !loading && (
                <div className="flex flex-col items-center justify-center py-16 text-center text-text-secondary">
                  <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center mb-4">
                    <Activity size={28} className="opacity-40" />
                  </div>
                  <p className="text-sm">Upload a chart and click Analyse Chart</p>
                  <p className="text-xs mt-2 opacity-60">AI will mark entry, targets, and stop loss directly on your chart</p>
                </div>
              )}

              {loading && (
                <div className="flex flex-col items-center justify-center py-12 gap-4">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                    <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-primary animate-pulse">Vision Engine Processing</p>
                    <p className="text-sm text-text-secondary mt-1">Identifying patterns &amp; levels...</p>
                  </div>
                </div>
              )}

              {result && !loading && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  {/* Signal hero */}
                  <div className={`p-5 rounded-2xl border flex items-center justify-between ${sigColor(result.signal)}`}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">Signal</p>
                      <h2 className="text-4xl font-bold tracking-tight">{result.signal}</h2>
                      <p className="text-sm mt-1 opacity-80">{result.pattern_detected}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs opacity-70 mb-1">Confidence</p>
                      <p className="text-4xl font-bold">{result.confidence}%</p>
                      <p className="text-xs mt-1 opacity-70">{result.trend}</p>
                    </div>
                  </div>

                  {/* Price levels */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-text-secondary uppercase tracking-wider">Price Levels</p>
                    <PriceRow label="📍 Entry"   value={result.entry?.price}       color="border-primary/30 bg-primary/5 text-text-primary" />
                    <PriceRow label="🎯 Target 1" value={result.targets?.[0]?.price} color="border-buy/30 bg-buy-dim text-buy" />
                    <PriceRow label="🎯 Target 2" value={result.targets?.[1]?.price} color="border-buy/20 bg-buy/5 text-buy/80" />
                    <PriceRow label="🛡️ Stop Loss" value={result.stop_loss?.price}   color="border-sell/30 bg-sell-dim text-sell" />
                  </div>

                  {/* RR */}
                  {result.risk_reward && (
                    <div className="p-3 bg-surface border border-border rounded-xl flex justify-between text-sm">
                      <span className="text-text-secondary font-medium">Risk : Reward</span>
                      <span className="font-bold text-primary font-mono">{result.risk_reward}</span>
                    </div>
                  )}

                  {/* Key observations */}
                  {result.key_observations?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-text-secondary uppercase tracking-wider">Key Observations</p>
                      {result.key_observations.map((obs, i) => (
                        <div key={i} className="flex items-start gap-2 bg-bg border border-border rounded-xl p-3 text-sm">
                          <CheckCircle size={14} className="text-primary flex-shrink-0 mt-0.5" />
                          <span className="text-text-secondary leading-relaxed">{obs}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Analysis text */}
                  {result.analysis && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-text-secondary uppercase tracking-wider">Analysis</p>
                      <div className="bg-bg border border-border rounded-xl p-4">
                        <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-wrap">{result.analysis}</p>
                      </div>
                    </div>
                  )}

                  {/* Trade suitability */}
                  <div className="flex gap-3">
                    <div className={`flex-1 p-3 rounded-xl border text-center text-xs font-bold
                      ${result.intraday_suitable ? 'bg-buy-dim border-buy/30 text-buy' : 'bg-surface border-border text-text-secondary'}`}>
                      {result.intraday_suitable ? '✅' : '❌'} Intraday
                    </div>
                    <div className={`flex-1 p-3 rounded-xl border text-center text-xs font-bold
                      ${result.swing_suitable ? 'bg-buy-dim border-buy/30 text-buy' : 'bg-surface border-border text-text-secondary'}`}>
                      {result.swing_suitable ? '✅' : '❌'} Swing Trade
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}