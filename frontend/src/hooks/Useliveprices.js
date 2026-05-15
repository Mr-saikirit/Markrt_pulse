import { useState, useEffect, useRef, useCallback } from 'react';
import { stockAPI } from '../services/api';
 
/**
 * useLivePrices
 * Polls /stocks/live every 2 seconds for a given list of symbols.
 * Returns: { prices: { SYMBOL: { current_price, price_change, price_change_pct } }, isLive }
 *
 * Usage:
 *   const { prices, isLive } = useLivePrices(['RELIANCE', 'TCS', 'INFY']);
 *   const livePrice = prices['RELIANCE']?.current_price ?? stock.current_price;
 */
export function useLivePrices(symbols = []) {
  const [prices, setPrices] = useState({});
  const [isLive, setIsLive] = useState(false);
  const intervalRef = useRef(null);
  const symbolsKey = symbols.join(','); // stable key for effect deps
 
  const fetchPrices = useCallback(async () => {
    if (!symbols || symbols.length === 0) return;
    try {
      const res = await stockAPI.getLivePrices(symbols);
      if (res.data?.prices) {
        setPrices(prev => ({ ...prev, ...res.data.prices }));
        setIsLive(true);
      }
    } catch (err) {
      // silently fail — keep showing last known prices
      setIsLive(false);
    }
  }, [symbolsKey]); // eslint-disable-line
 
  useEffect(() => {
    if (!symbols || symbols.length === 0) return;
 
    // Fetch immediately on mount / symbols change
    fetchPrices();
 
    // Then poll every 2 seconds
    intervalRef.current = setInterval(fetchPrices, 2000);
 
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [symbolsKey]); // re-run only when the symbol list changes
 
  return { prices, isLive };
}
 
/**
 * useSingleLivePrice
 * Polls /stocks/live every 2 seconds for a single symbol.
 * Returns the merged stock object with live price overlaid.
 *
 * Usage:
 *   const { liveStock } = useSingleLivePrice(symbol, baseStock);
 */
export function useSingleLivePrice(symbol, baseStock) {
  const { prices, isLive } = useLivePrices(symbol ? [symbol] : []);
 
  const liveData = prices[symbol];
  const liveStock = baseStock && liveData
    ? { ...baseStock, ...liveData }
    : baseStock;
 
  return { liveStock, isLive };
}