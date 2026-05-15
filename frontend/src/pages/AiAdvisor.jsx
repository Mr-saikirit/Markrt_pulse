import { useState, useEffect, useCallback } from 'react';
import { stockAPI } from '../services/api';
import StockCard from '../components/StockCard';
import { Activity, BrainCircuit, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AiAdvisor() {
    const [stocks, setStocks] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchRecommendations = useCallback(async () => {
        setLoading(true);
        try {
            const res = await stockAPI.getAll({ limit: 100 });
            // Sort by confidence descending
            const sorted = res.data.stocks.sort((a, b) => b.confidence - a.confidence);
            setStocks(sorted);
        } catch (err) {
            console.error('Failed to fetch AI recommendations:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRecommendations();
    }, [fetchRecommendations]);

    const strongBuys = stocks.filter(s => s.signal === 'BUY' && s.confidence >= 75).slice(0, 8);
    const strongSells = stocks.filter(s => s.signal === 'SELL' && s.confidence >= 75).slice(0, 8);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8 pb-10 max-w-7xl mx-auto"
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <BrainCircuit size={28} className="text-primary" /> AI Advisor
                    </h1>
                    <p className="text-text-secondary mt-1 text-sm">Powered by deep learning and technical analysis.</p>
                </div>
                <button onClick={fetchRecommendations} className="btn-secondary flex items-center gap-2 shadow-sm">
                    <RefreshCw size={16} /> Refresh Signals
                </button>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-bg border border-primary/20 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
                <div className="flex-1 relative z-10">
                    <h2 className="text-2xl font-bold mb-3 flex items-center gap-2">
                        <Activity size={24} className="text-primary" /> How it works
                    </h2>
                    <p className="text-text-secondary leading-relaxed max-w-2xl">
                        Our algorithmic engine continuously analyzes millions of data points across price action,
                        volume, Bollinger Bands, MACD, and RSI. It computes a unified <strong>Confidence Score</strong>
                        to generate automated BUY, SELL, or HOLD recommendations natively executed in real-time.
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className="card h-40 animate-pulse bg-surface-hover" />
                    ))}
                </div>
            ) : (
                <>
                    <section>
                        <div className="flex items-center gap-2 mb-6 border-b border-border pb-4">
                            <TrendingUp size={24} className="text-buy" />
                            <h2 className="text-2xl font-bold">Strong Buys</h2>
                            <span className="ml-2 text-xs font-bold bg-buy/10 text-buy px-2.5 py-1 rounded-full">{strongBuys.length} Assets</span>
                        </div>

                        {strongBuys.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {strongBuys.map(stock => (
                                    <StockCard key={stock.symbol} stock={stock} />
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-text-secondary bg-surface border border-border rounded-xl">
                                No strong buy signals detected currently.
                            </div>
                        )}
                    </section>

                    <section className="pt-8">
                        <div className="flex items-center gap-2 mb-6 border-b border-border pb-4">
                            <TrendingDown size={24} className="text-sell" />
                            <h2 className="text-2xl font-bold">Strong Sells</h2>
                            <span className="ml-2 text-xs font-bold bg-sell/10 text-sell px-2.5 py-1 rounded-full">{strongSells.length} Assets</span>
                        </div>

                        {strongSells.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {strongSells.map(stock => (
                                    <StockCard key={stock.symbol} stock={stock} />
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-text-secondary bg-surface border border-border rounded-xl">
                                No strong sell signals detected currently.
                            </div>
                        )}
                    </section>
                </>
            )}

        </motion.div>
    );
}
