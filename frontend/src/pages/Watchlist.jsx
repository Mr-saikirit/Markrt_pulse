import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { stockAPI } from '../services/api';
import StockCard from '../components/StockCard';
import { useLivePrices } from '../hooks/Useliveprices';
import { Star, AlertCircle, Search, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Watchlist() {
  const navigate = useNavigate();
  const [watchlistSymbols, setWatchlistSymbols] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load symbols from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('marketpulse_watchlist');
    if (saved) {
      try { setWatchlistSymbols(JSON.parse(saved)); }
      catch (e) { setWatchlistSymbols([]); }
    } else {
      setWatchlistSymbols([]);
    }
  }, []);

  const fetchWatchlistData = useCallback(async () => {
    if (watchlistSymbols.length === 0) {
      setStocks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const promises = watchlistSymbols.map(sym => stockAPI.getStock(sym).catch(() => null));
      const results = await Promise.all(promises);
      setStocks(results.filter(res => res?.data).map(res => res.data));
    } catch (err) {
      console.error('Failed to fetch watchlist:', err);
    } finally {
      setLoading(false);
    }
  }, [watchlistSymbols]);

  useEffect(() => { fetchWatchlistData(); }, [fetchWatchlistData]);

  // Live prices for watchlist symbols — every 2 seconds
  const { prices: livePrices, isLive } = useLivePrices(watchlistSymbols);

  const handleRemove = (symbol) => {
    const newList = watchlistSymbols.filter(s => s !== symbol);
    setWatchlistSymbols(newList);
    localStorage.setItem('marketpulse_watchlist', JSON.stringify(newList));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Star size={28} className="text-primary fill-primary" /> My Watchlist
          </h1>
          <p className="text-text-secondary mt-1 text-sm">Keep an eye on the stocks you care about the most.</p>
        </div>
        <div className="flex items-center gap-3">
          {isLive && watchlistSymbols.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-buy/30 bg-buy-dim text-buy text-xs font-mono font-bold">
              <div className="w-1.5 h-1.5 rounded-full bg-buy animate-pulse" />
              Live · 2s
            </div>
          )}
          <button onClick={() => navigate('/explore')} className="btn-secondary flex items-center gap-2 shadow-sm">
            <Plus size={16} /> Add Stocks
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-40 animate-pulse bg-surface-hover" />
          ))}
        </div>
      ) : watchlistSymbols.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-surface border border-border rounded-3xl text-center py-24 px-4 mt-8 flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-bg rounded-full flex items-center justify-center mb-6 border border-border">
            <Star size={32} className="text-text-secondary opacity-50" />
          </div>
          <h3 className="text-2xl font-bold mb-2">Nothing to watch yet</h3>
          <p className="text-text-secondary max-w-sm mx-auto mb-8">
            Look for the star icon on stock detail pages to add them here and track their live movements.
          </p>
          <button onClick={() => navigate('/explore')} className="btn-primary flex items-center gap-2 text-lg px-8 py-4">
            <Search size={18} /> Discover Stocks
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
          {stocks.map(stock => (
            <div key={stock.symbol} className="relative group">
              <StockCard
                stock={stock}
                livePrice={livePrices[stock.symbol]}
              />
              <button
                onClick={(e) => { e.stopPropagation(); handleRemove(stock.symbol); }}
                className="absolute top-3 right-3 p-2 bg-surface rounded-full shadow-lg border border-border opacity-0 group-hover:opacity-100 transition-opacity hover:text-sell"
                title="Remove from Watchlist"
              >
                <AlertCircle size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}