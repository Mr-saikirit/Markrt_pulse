import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { stockAPI, portfolioAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { ArrowLeft, Target, Shield, TrendingUp, TrendingDown, Clock, Activity, AlertCircle, Star } from 'lucide-react';
import { motion } from 'framer-motion';

function MetricCard({ label, value, color, icon: Icon }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-4 flex flex-col justify-between h-full">
      <div className="flex items-center gap-2 mb-2">
        {Icon && <Icon size={14} className="text-text-secondary" />}
        <p className="text-text-secondary text-xs uppercase tracking-wider font-semibold">{label}</p>
      </div>
      <p className={`font-mono font-bold text-lg ${color || 'text-text-primary'}`}>{value}</p>
    </div>
  );
}

export default function StockDetail() {
  const { symbol } = useParams();
  const navigate = useNavigate();
  const { balance, deductBalance, refundBalance } = useAuth();
  const [stock, setStock] = useState(null);
  const [history, setHistory] = useState([]);
  const [period, setPeriod] = useState('1d');
  const [loading, setLoading] = useState(true);

  // Watchlist State
  const [isWatchlisted, setIsWatchlisted] = useState(false);

  // Modal State
  const [addModal, setAddModal] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addMsg, setAddMsg] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [stockRes, histRes] = await Promise.all([
          stockAPI.getStock(symbol),
          stockAPI.getHistory(symbol, period)
        ]);
        setStock(stockRes.data);
        setHistory(histRes.data.data || []);
        setBuyPrice(stockRes.data.current_price?.toString());

        // Check watchlist
        const saved = localStorage.getItem('marketpulse_watchlist');
        if (saved) {
          const wList = JSON.parse(saved);
          setIsWatchlisted(wList.includes(symbol));
        }

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [symbol, period]);

  // Live polling effect for single stock and chart
  useEffect(() => {
    if (!stock) return;

    const pollData = async () => {
      try {
        const [res, histRes] = await Promise.all([
          stockAPI.getLivePrices([symbol]),
          stockAPI.getHistory(symbol, period)
        ]);

        const livePrice = res.data?.prices?.[symbol];
        if (livePrice) {
          setStock(prev => ({
            ...prev,
            current_price: livePrice.current_price,
            price_change_pct: livePrice.price_change_pct,
            price_change: livePrice.price_change
          }));
        }

        if (histRes.data?.data) {
          setHistory(histRes.data.data);
        }
      } catch (err) {
        console.error('Live polling failed:', err);
      }
    };

    const intervalId = setInterval(pollData, 60000); // 1 minute
    return () => clearInterval(intervalId);
  }, [symbol, period, stock?.symbol]);

  const handleAddPortfolio = async () => {
    const totalCost = parseFloat(quantity) * parseFloat(buyPrice);

    // Check if user has enough balance
    if (isNaN(totalCost) || totalCost <= 0) {
      setAddMsg('❌ Enter valid quantity and price');
      return;
    }
    if (balance < totalCost) {
      setAddMsg(`❌ Insufficient balance. Need ₹${totalCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })} but you have ₹${balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
      return;
    }

    setAddLoading(true);
    setAddMsg('');
    try {
      await portfolioAPI.add({ symbol, quantity: parseFloat(quantity), buy_price: parseFloat(buyPrice) });
      deductBalance(totalCost);  // ← deduct from balance
      setAddMsg(`✅ Order placed! ₹${totalCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })} deducted`);
      setTimeout(() => { setAddModal(false); setAddMsg(''); setQuantity(''); }, 1800);
    } catch (err) {
      setAddMsg('❌ ' + (err.response?.data?.detail || 'Failed to add'));
    } finally {
      setAddLoading(false);
    }
  };

  const toggleWatchlist = () => {
    let saved = [];
    try {
      const stored = localStorage.getItem('marketpulse_watchlist');
      if (stored) saved = JSON.parse(stored);
    } catch (e) { }

    let newList;
    if (isWatchlisted) {
      newList = saved.filter(s => s !== symbol);
    } else {
      if (!saved.includes(symbol)) {
        newList = [...saved, symbol];
      } else {
        newList = saved;
      }
    }
    localStorage.setItem('marketpulse_watchlist', JSON.stringify(newList));
    setIsWatchlisted(!isWatchlisted);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-surface border border-border rounded-lg p-3 shadow-xl z-50">
        <p className="text-text-secondary text-xs mb-1 font-mono">{label}</p>
        <p className="font-mono font-bold text-lg text-text-primary">
          ₹{payload[0]?.value?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!stock) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle size={48} className="text-text-secondary mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">Stock Not Found</h2>
        <p className="text-text-secondary mb-6">We couldn't locate data for symbol: {symbol}</p>
        <button onClick={() => navigate('/explore')} className="btn-primary">Browse Explore</button>
      </div>
    );
  }

  const isUp = stock.price_change_pct >= 0;
  const mainColor = isUp ? '#00d09c' : '#eb5b3c';
  const signalColorClass = stock.signal === 'BUY' ? 'text-buy' : stock.signal === 'SELL' ? 'text-sell' : 'text-hold';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-4xl mx-auto pb-32" // Padding bottom for sticky action bar
    >

      {/* Header Section */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2.5 rounded-full bg-surface border border-border hover:bg-surface-hover transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{stock.symbol}</h1>
            <p className="text-text-secondary text-sm mt-0.5">{stock.name}</p>
          </div>
        </div>

        <button
          onClick={toggleWatchlist}
          className={`p-3 rounded-full border transition-all ${isWatchlisted ? 'bg-primary/20 border-primary text-primary shadow-glow-primary' : 'bg-surface border-border text-text-secondary hover:text-text-primary'}`}
          title={isWatchlisted ? "Remove from Watchlist" : "Add to Watchlist"}
        >
          <Star size={22} className={isWatchlisted ? 'fill-primary' : ''} />
        </button>
      </div>

      {/* Hero Price Section */}
      <div className="mb-8">
        <p className="text-5xl font-bold tracking-tight font-mono">
          ₹{stock.current_price?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <div className={`flex items-center gap-2 mt-2 font-medium text-lg ${isUp ? 'text-buy' : 'text-sell'}`}>
          {isUp ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          <span>
            {isUp ? '+' : ''}{stock.price_change?.toFixed(2)} ({isUp ? '+' : ''}{stock.price_change_pct?.toFixed(2)}%)
          </span>
          <span className="text-xs text-text-secondary bg-surface px-2 py-0.5 rounded ml-2">1D</span>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="mb-4 h-[350px] w-full -ml-4 md:ml-0 md:w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={mainColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={mainColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              hide
            />
            <YAxis
              domain={['auto', 'auto']}
              hide
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#333', strokeWidth: 1, strokeDasharray: '4 4' }} />
            {stock.moving_average_50 && (
              <ReferenceLine y={stock.moving_average_50} stroke="#f5a623" strokeDasharray="3 3" opacity={0.5} />
            )}
            <Area
              type="monotone"
              dataKey="close"
              stroke={mainColor}
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorPrice)"
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Time Filters directly under chart */}
      <div className="flex items-center justify-between border-b border-border pb-4 mb-8">
        <div className="flex gap-1 md:gap-2">
          {['1d', '5d', '1mo', '3mo', '6mo', '1y', '5y'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${period === p
                  ? 'bg-text-primary text-bg'
                  : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                }`}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Complete Technical & AI Overview */}
      <div className="space-y-8">

        {/* AI Analysis Block */}
        <section>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Activity size={20} className="text-primary" /> AI Insights
          </h2>
          <div className="bg-gradient-to-br from-surface to-bg border border-border rounded-2xl p-6 relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl -mr-10 -mt-10 opacity-20 pointer-events-none ${stock.signal === 'BUY' ? 'bg-buy' : stock.signal === 'SELL' ? 'bg-sell' : 'bg-hold'}`} />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div>
                <p className="text-text-secondary text-sm font-semibold uppercase tracking-wider mb-1">Recommendation</p>
                <div className="flex items-center gap-3">
                  <h3 className={`text-4xl font-bold tracking-tight ${signalColorClass}`}>{stock.signal || 'HOLD'}</h3>
                  <div className="px-3 py-1 rounded bg-surface border border-border text-sm font-bold">
                    {stock.confidence}% Conviction
                  </div>
                </div>
              </div>

              <div className="flex gap-6">
                <div>
                  <p className="text-text-secondary text-xs uppercase tracking-wider mb-1 flex items-center gap-1"><Target size={12} /> Target</p>
                  <p className="font-mono font-bold text-xl text-text-primary">₹{stock.target?.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs uppercase tracking-wider mb-1 flex items-center gap-1"><Shield size={12} /> Stop Loss</p>
                  <p className="font-mono font-bold text-xl text-text-primary">₹{stock.stop_loss?.toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>

            {stock.signal_reasons?.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border/50">
                <p className="text-sm text-text-secondary font-semibold mb-3">Key Factors:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {stock.signal_reasons.map((r, i) => {
                    const isBullish = r.toLowerCase().includes('bullish') || r.toLowerCase().includes('oversold');
                    const isBearish = r.toLowerCase().includes('bearish') || r.toLowerCase().includes('overbought');
                    return (
                      <div key={i} className="flex items-start gap-2 bg-bg/50 p-3 rounded-lg border border-border/50">
                        <div className={`mt-0.5 min-w-2 h-2 rounded-full ${isBullish ? 'bg-buy' : isBearish ? 'bg-sell' : 'bg-hold'}`} />
                        <p className="text-sm leading-tight text-text-primary">{r}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Technical Grid */}
        <section>
          <h2 className="text-xl font-bold mb-4">Technicals</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="RSI (14)" value={stock.rsi?.toFixed(1)} icon={Activity}
              color={stock.rsi < 30 ? 'text-buy' : stock.rsi > 70 ? 'text-sell' : 'text-text-primary'} />
            <MetricCard label="MACD" value={stock.macd?.toFixed(2)} icon={TrendingUp}
              color={stock.macd > 0 ? 'text-buy' : 'text-sell'} />
            <MetricCard label="50 Day MA" value={`₹${stock.moving_average_50?.toFixed(2) || 0}`} icon={Clock} />
            <MetricCard label="200 Day MA" value={`₹${stock.moving_average_200?.toFixed(2) || 0}`} icon={Clock} />
            <MetricCard label="52W High" value={`₹${stock.fifty_two_week_high?.toFixed(2) || 0}`} />
            <MetricCard label="52W Low" value={`₹${stock.fifty_two_week_low?.toFixed(2) || 0}`} />
            <MetricCard label="BB Upper" value={`₹${stock.bollinger_upper?.toFixed(2) || 0}`} />
            <MetricCard label="BB Lower" value={`₹${stock.bollinger_lower?.toFixed(2) || 0}`} />
          </div>
        </section>

      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-bg border-t border-border p-4 z-40 pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
        <div className="max-w-4xl mx-auto flex gap-4">
          {/* In Groww, Sell is Red, Buy is Green. Both buttons are massive. */}
          <button
            onClick={() => setAddModal(true)}
            className="flex-1 bg-sell hover:bg-[#d44e31] text-white font-bold text-lg py-4 rounded-xl transition-all active:scale-95 shadow-glow-sell"
          >
            SELL
          </button>
          <button
            onClick={() => setAddModal(true)}
            className="flex-1 bg-buy hover:bg-[#00b889] text-black font-bold text-lg py-4 rounded-xl transition-all active:scale-95 shadow-glow-primary"
          >
            BUY
          </button>
        </div>
      </div>

      {/* Add to Portfolio Modal */}
      {addModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-surface w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-6 md:p-8 border border-border"
          >
            <h3 className="font-bold text-2xl mb-1 tracking-tight">Order {stock.symbol}</h3>
            <p className="text-text-secondary mb-6 text-sm">Add this simulated order to your portfolio.</p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Quantity (Shares)</label>
                <input type="number" className="w-full bg-bg border border-border rounded-xl px-4 py-4 text-xl font-mono text-white placeholder-text-secondary/50 focus:outline-none focus:border-primary transition-all" value={quantity}
                  onChange={e => setQuantity(e.target.value)} placeholder="0" autoFocus />
              </div>
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 block">Buy Price (₹)</label>
                <input type="number" className="w-full bg-bg border border-border rounded-xl px-4 py-4 text-xl font-mono text-white placeholder-text-secondary/50 focus:outline-none focus:border-primary transition-all" value={buyPrice}
                  onChange={e => setBuyPrice(e.target.value)} placeholder={stock.current_price} />
              </div>

              {/* Cost summary */}
              {quantity && buyPrice && (
                <div className="bg-bg border border-border rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Total Cost</span>
                    <span className="font-mono font-bold text-white">
                      ₹{(parseFloat(quantity) * parseFloat(buyPrice)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Available Balance</span>
                    <span className={`font-mono font-bold ${balance >= parseFloat(quantity) * parseFloat(buyPrice) ? 'text-buy' : 'text-sell'}`}>
                      ₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  {balance >= parseFloat(quantity) * parseFloat(buyPrice) && (
                    <div className="flex justify-between text-sm border-t border-border pt-2">
                      <span className="text-text-secondary">Balance After</span>
                      <span className="font-mono font-bold text-text-primary">
                        ₹{(balance - parseFloat(quantity) * parseFloat(buyPrice)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {addMsg && (
                <div className={`p-3 rounded-lg text-sm font-medium ${addMsg.includes('✅') ? 'bg-buy-dim text-buy' : 'bg-sell-dim text-sell'}`}>
                  {addMsg}
                </div>
              )}

              <div className="flex gap-3 mt-6 pt-2">
                <button onClick={() => setAddModal(false)} className="btn-secondary flex-1 py-4 text-lg">Cancel</button>
                <button onClick={handleAddPortfolio} disabled={!quantity || !buyPrice || addLoading}
                  className="btn-primary flex-[2] flex items-center justify-center gap-2 disabled:opacity-50 py-4 text-lg">
                  {addLoading ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : 'Confirm Order'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}