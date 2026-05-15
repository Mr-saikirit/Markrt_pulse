import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { stockAPI } from '../services/api';
import StockCard from '../components/StockCard';
import { useLivePrices } from '../hooks/Useliveprices';
import { Search, Compass, Filter, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Explore() {
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [filter, setFilter] = useState('ALL');

  const fetchData = useCallback(async () => {
    try {
      const res = await stockAPI.getAll({ limit: 100 });
      setStocks(res.data.stocks);
    } catch (err) {
      console.error('Failed to fetch stocks:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Live prices for ALL loaded stocks — refresh every 2s
  const stockSymbols = stocks.map(s => s.symbol);
  const { prices: livePrices, isLive } = useLivePrices(stockSymbols);

  // Debounced search
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length < 1) {
        setSearchResults(null);
        return;
      }
      setIsSearching(true);
      try {
        const res = await stockAPI.search(searchQuery.trim());
        setSearchResults(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSearchSubmit = (symbol) => {
    navigate(`/stock/${symbol.toUpperCase()}`);
  };

  const filteredStocks = filter === 'ALL' ? stocks : stocks.filter(s => s.signal === filter);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Compass size={28} className="text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Explore</h1>
        </div>
        {/* Live indicator */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono font-medium
          ${isLive ? 'border-buy/30 bg-buy-dim text-buy' : 'border-border bg-surface text-text-secondary'}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-buy animate-pulse' : 'bg-text-secondary'}`} />
          {isLive ? 'Live · 2s' : 'Loading...'}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative z-20">
        <div className="relative group">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            className="w-full bg-surface border-2 border-border focus:border-primary rounded-2xl pl-12 pr-4 py-4 text-lg text-text-primary placeholder-text-secondary focus:outline-none focus:ring-4 focus:ring-primary-dim transition-all shadow-sm"
            placeholder="Search for companies, symbols, or ETFs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {isSearching && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {/* Search Results Dropdown */}
        {searchResults && searchQuery.trim().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-full left-0 right-0 mt-3 bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden"
          >
            {searchResults.results?.length > 0 ? (
              <div className="max-h-96 overflow-y-auto">
                {searchResults.results.map(s => {
                  const live = livePrices[s.symbol];
                  const price = live?.current_price ?? s.current_price;
                  const pct = live?.price_change_pct ?? s.price_change_pct;
                  return (
                    <div key={s.id} onClick={() => handleSearchSubmit(s.symbol)}
                      className="flex justify-between items-center p-4 hover:bg-surface-hover cursor-pointer border-b border-border last:border-0 transition-colors">
                      <div>
                        <p className="font-bold text-lg leading-none">{s.symbol}</p>
                        <p className="text-sm text-text-secondary mt-1">{s.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold">₹{price?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                        <div className={`flex items-center justify-end gap-1 text-xs font-bold mt-1 ${pct >= 0 ? 'text-buy' : 'text-sell'}`}>
                          {pct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                          {Math.abs(pct)?.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 text-center text-text-secondary border-t border-border">
                <p>No matching stocks found in database.</p>
                {searchResults.suggestions?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-sm mb-3">Suggestions:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {searchResults.suggestions.map(s => (
                        <button key={s} onClick={() => handleSearchSubmit(s)}
                          className="bg-primary-dim text-primary hover:bg-primary hover:text-black font-semibold rounded-lg px-4 py-2 transition-all text-sm">
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between mt-8 mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Filter size={18} className="text-text-secondary" /> Screener
        </h2>
        <div className="flex gap-2">
          {['ALL', 'BUY', 'SELL', 'HOLD'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shadow-sm
                ${filter === f
                  ? f === 'BUY' ? 'bg-buy text-black'
                    : f === 'SELL' ? 'bg-sell text-white'
                      : f === 'HOLD' ? 'bg-hold text-black'
                        : 'bg-primary text-black'
                  : 'bg-surface hover:bg-surface-hover text-text-secondary border border-border'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card h-40 animate-pulse bg-surface-hover" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredStocks.map(stock => (
            <StockCard
              key={stock.symbol}
              stock={stock}
              livePrice={livePrices[stock.symbol]}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}