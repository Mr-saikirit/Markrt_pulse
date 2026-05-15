import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { stockAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { colors, getSignalColor, getSignalBgColor } from '../theme';

function StockCard({ item, onPress }) {
  const isUp = item.price_change_pct >= 0;
  const sigColor = getSignalColor(item.signal);
  const sigBg = getSignalBgColor(item.signal);

  return (
    <TouchableOpacity style={styles.stockCard} onPress={() => onPress(item)}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.stockName} numberOfLines={1}>{item.name || item.symbol}</Text>
        </View>
        <View style={[styles.signalBadge, { backgroundColor: sigBg, borderColor: `${sigColor}40` }]}>
          <Text style={[styles.signalText, { color: sigColor }]}>{item.signal}</Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <Text style={styles.price}>₹{item.current_price?.toLocaleString('en-IN')}</Text>
        <Text style={[styles.change, { color: isUp ? colors.buy : colors.sell }]}>
          {isUp ? '+' : ''}{item.price_change_pct?.toFixed(2)}%
        </Text>
      </View>

      <View style={styles.metricsRow}>
        <View>
          <Text style={styles.metricLabel}>RSI</Text>
          <Text style={[styles.metricValue, { color: item.rsi < 30 ? colors.buy : item.rsi > 70 ? colors.sell : colors.textPrimary }]}>
            {item.rsi?.toFixed(1)}
          </Text>
        </View>
        <View>
          <Text style={styles.metricLabel}>Target</Text>
          <Text style={[styles.metricValue, { color: colors.buy }]}>₹{item.target}</Text>
        </View>
        <View>
          <Text style={styles.metricLabel}>SL</Text>
          <Text style={[styles.metricValue, { color: colors.sell }]}>₹{item.stop_loss}</Text>
        </View>
        <View style={styles.confBar}>
          <Text style={styles.metricLabel}>Confidence</Text>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${item.confidence}%`, backgroundColor: sigColor }]} />
          </View>
          <Text style={styles.confText}>{item.confidence}%</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [stocks, setStocks] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('ALL');

  const load = useCallback(async () => {
    try {
      const [stocksRes, overviewRes] = await Promise.all([
        stockAPI.getAll({ limit: 30 }),
        stockAPI.getOverview(),
      ]);
      setStocks(stocksRes.data.stocks || []);
      setOverview(overviewRes.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const filtered = filter === 'ALL' ? stocks : stocks.filter(s => s.signal === filter);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading market data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day, {user?.name?.split(' ')[0]} 👋</Text>
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>NSE LIVE</Text>
          </View>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      {overview && (
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{overview.total_stocks}</Text>
            <Text style={styles.statLabel}>Tracked</Text>
          </View>
          <View style={[styles.stat, styles.statBuy]}>
            <Text style={[styles.statValue, { color: colors.buy }]}>{overview.buy_signals}</Text>
            <Text style={styles.statLabel}>BUY</Text>
          </View>
          <View style={[styles.stat, styles.statSell]}>
            <Text style={[styles.statValue, { color: colors.sell }]}>{overview.sell_signals}</Text>
            <Text style={styles.statLabel}>SELL</Text>
          </View>
          <View style={[styles.stat, styles.statHold]}>
            <Text style={[styles.statValue, { color: colors.hold }]}>{overview.hold_signals}</Text>
            <Text style={styles.statLabel}>HOLD</Text>
          </View>
        </View>
      )}

      {/* Filter */}
      <View style={styles.filterRow}>
        {['ALL', 'BUY', 'SELL', 'HOLD'].map(f => (
          <TouchableOpacity key={f} style={[styles.filterBtn, filter === f && styles.filterBtnActive(f)]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, filter === f && { color: '#fff' }]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stocks List */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.symbol}
        renderItem={({ item }) => (
          <StockCard item={item} onPress={(s) => navigation.navigate('StockDetail', { symbol: s.symbol })} />
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[colors.accent]} tintColor={colors.accent} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="stats-chart" size={40} color={colors.textSecondary} style={{ opacity: 0.3 }} />
            <Text style={styles.emptyText}>No stocks found. Pull to refresh.</Text>
          </View>
        }
        contentContainerStyle={{ padding: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  loadingText: { color: colors.textSecondary, marginTop: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingTop: 50, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  greeting: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.buy },
  liveText: { fontSize: 11, color: colors.textSecondary, fontFamily: 'monospace' },
  logoutBtn: { padding: 8 },
  statsRow: { flexDirection: 'row', padding: 12, gap: 8 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  statBuy: { borderColor: `${colors.buy}30` },
  statSell: { borderColor: `${colors.sell}30` },
  statHold: { borderColor: `${colors.hold}30` },
  statValue: { fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8, gap: 6 },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  filterBtnActive: (f) => ({ backgroundColor: f === 'BUY' ? colors.buy : f === 'SELL' ? colors.sell : f === 'HOLD' ? colors.hold : colors.accent, borderColor: 'transparent' }),
  filterText: { fontSize: 12, fontWeight: 'bold', color: colors.textSecondary, fontFamily: 'monospace' },
  stockCard: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  symbol: { fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  stockName: { fontSize: 11, color: colors.textSecondary, marginTop: 2, maxWidth: 180 },
  signalBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  signalText: { fontSize: 11, fontWeight: 'bold', fontFamily: 'monospace' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  price: { fontSize: 22, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  change: { fontSize: 14, fontWeight: '600', fontFamily: 'monospace' },
  metricsRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  metricLabel: { fontSize: 10, color: colors.textSecondary, marginBottom: 2 },
  metricValue: { fontSize: 13, fontWeight: '600', color: colors.textPrimary, fontFamily: 'monospace' },
  confBar: { flex: 1 },
  progressBg: { height: 4, backgroundColor: colors.border, borderRadius: 2, marginBottom: 2 },
  progressFill: { height: 4, borderRadius: 2 },
  confText: { fontSize: 10, color: colors.textSecondary, fontFamily: 'monospace' },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: colors.textSecondary, marginTop: 12 },
});
