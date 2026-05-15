import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
 
/**
 * StockCard
 * Accepts a `livePrice` prop (from useLivePrices hook in parent).
 * When livePrice changes, flashes green/red briefly to signal the update.
 */
export default function StockCard({ stock, livePrice }) {
  // Merge live price into displayed data
  const displayPrice = livePrice?.current_price ?? stock.current_price;
  const displayChange = livePrice?.price_change ?? stock.price_change;
  const displayChangePct = livePrice?.price_change_pct ?? stock.price_change_pct;
 
  const navigate = useNavigate();
  const prevPriceRef = useRef(displayPrice);
  const [flash, setFlash] = useState(null); // 'up' | 'down' | null
 
  // Flash animation when price changes
  useEffect(() => {
    if (prevPriceRef.current === undefined || prevPriceRef.current === displayPrice) {
      prevPriceRef.current = displayPrice;
      return;
    }
    const direction = displayPrice > prevPriceRef.current ? 'up' : 'down';
    setFlash(direction);
    prevPriceRef.current = displayPrice;
    const t = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(t);
  }, [displayPrice]);
 
  const isUp = displayChangePct > 0;
  const isDown = displayChangePct < 0;
  const colorClass = isUp ? 'text-buy' : isDown ? 'text-sell' : 'text-text-secondary';
  const signalColor = stock.signal === 'BUY' ? 'text-buy bg-buy-dim border-buy/20'
    : stock.signal === 'SELL' ? 'text-sell bg-sell-dim border-sell/20'
      : 'text-hold bg-hold-dim border-hold/20';
 
  const flashBg = flash === 'up'
    ? 'ring-1 ring-buy/50 bg-buy/5'
    : flash === 'down'
      ? 'ring-1 ring-sell/50 bg-sell/5'
      : '';
 
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`card cursor-pointer flex flex-col justify-between group transition-all duration-300 ${flashBg}`}
      onClick={() => navigate(`/stock/${stock.symbol}`)}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="min-w-0 pr-2">
          <h3 className="font-bold text-text-primary text-base truncate">{stock.symbol}</h3>
          <p className="text-xs text-text-secondary truncate mt-0.5">{stock.name || 'NSE Stock'}</p>
        </div>
        <div className={`px-2 py-0.5 rounded text-[10px] font-bold border ${signalColor}`}>
          {stock.signal || 'HOLD'}
        </div>
      </div>
 
      <div className="mt-4 flex items-end justify-between">
        <div>
          <AnimatePresence mode="wait">
            <motion.p
              key={displayPrice}
              initial={{ opacity: 0.6, y: flash === 'up' ? -4 : flash === 'down' ? 4 : 0 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`text-xl font-semibold tracking-tight transition-colors duration-300 ${
                flash === 'up' ? 'text-buy' : flash === 'down' ? 'text-sell' : 'text-text-primary'
              }`}
            >
              ₹{displayPrice?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </motion.p>
          </AnimatePresence>
 
          <div className={`flex items-center gap-1 text-xs font-medium mt-1 ${colorClass}`}>
            {isUp ? <TrendingUp size={12} /> : isDown ? <TrendingDown size={12} /> : <Minus size={12} />}
            <span>
              {isUp ? '+' : ''}{displayChange?.toFixed(2)} ({isUp ? '+' : ''}{displayChangePct?.toFixed(2)}%)
            </span>
          </div>
        </div>
 
        {stock.rsi && (
          <div className="text-right flex flex-col items-end">
            <span className="text-[10px] text-text-secondary uppercase font-semibold">RSI</span>
            <span className={`text-sm font-semibold opacity-90 ${
              stock.rsi < 30 ? 'text-buy' : stock.rsi > 70 ? 'text-sell' : 'text-text-primary'
            }`}>
              {Math.round(stock.rsi)}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}