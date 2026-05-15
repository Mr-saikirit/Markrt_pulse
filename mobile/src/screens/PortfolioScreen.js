import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { portfolioAPI } from '../services/api';
import { colors, getSignalColor } from '../theme';

export default function PortfolioScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await portfolioAPI.get();
      setData(res.data);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const handleRemove = async (symbol) => {
    Alert.alert('Remove Stock', `Remove ${symbol} from portfolio?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          await portfolioAPI.remove(symbol);
          await load();
        } catch {}
      }}
    ]);
  };

  if (loading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={colors.accent} /></View>;
  }

  const summary = data?.summary;
  const portfolio = data?.portfolio || [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Portfolio</Text>
      </View>

      {summary && portfolio.length > 0 && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>Invested</Text>
              <Text style={styles.summaryValue}>₹{summary.total_invested?.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.summaryLabel}>Current Value</Text>
              <Text style={styles.summaryValue}>₹{summary.total_current_value?.toLocaleString('en-IN')}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.pnlRow}>
            <Text style={styles.pnlLabel}>Total P&L</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.pnlValue, { color: summary.total_pnl >= 0 ? colors.buy : colors.sell }]}>
                {summary.total_pnl >= 0 ? '+' : ''}₹{summary.total_pnl?.toLocaleString('en-IN')}
              </Text>
              <Text style={[styles.pnlPct, { color: summary.total_pnl >= 0 ? colors.buy : colors.sell }]}>
                {summary.total_pnl_pct >= 0 ? '+' : ''}{summary.total_pnl_pct?.toFixed(2)}%
              </Text>
            </View>
          </View>
        </View>
      )}

      {portfolio.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="briefcase-outline" size={60} color={colors.textSecondary} style={{ opacity: 0.3 }} />
          <Text style={styles.emptyTitle}>Portfolio is empty</Text>
          <Text style={styles.emptyText}>Search for stocks and add them to track your investments</Text>
          <TouchableOpacity style={styles.searchBtn} onPress={() => navigation.navigate('Search')}>
            <Text style={styles.searchBtnText}>Search Stocks</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={portfolio}
          keyExtractor={item => item.symbol}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.accent} />}
          renderItem={({ item }) => {
            const pnlPos = item.pnl >= 0;
            return (
              <TouchableOpacity style={styles.stockItem} 
                onPress={() => navigation.navigate('StockDetail', { symbol: item.symbol })}>
                <View style={styles.stockLeft}>
                  <View style={styles.stockHeader}>
                    <Text style={styles.symbol}>{item.symbol}</Text>
                    <Text style={[styles.signal, { color: getSignalColor(item.signal) }]}>{item.signal}</Text>
                  </View>
                  <Text style={styles.stockName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.stockMeta}>
                    {item.quantity} shares @ ₹{item.buy_price}
                  </Text>
                </View>
                <View style={styles.stockRight}>
                  <Text style={styles.currentPrice}>₹{item.current_price?.toLocaleString('en-IN')}</Text>
                  <Text style={[styles.pnl, { color: pnlPos ? colors.buy : colors.sell }]}>
                    {pnlPos ? '+' : ''}₹{item.pnl?.toLocaleString('en-IN')}
                  </Text>
                  <Text style={[styles.pnlPct2, { color: pnlPos ? colors.buy : colors.sell }]}>
                    {pnlPos ? '+' : ''}{item.pnl_pct?.toFixed(2)}%
                  </Text>
                  <TouchableOpacity onPress={() => handleRemove(item.symbol)} style={styles.removeBtn}>
                    <Ionicons name="trash-outline" size={14} color={colors.sell} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ padding: 12 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { padding: 16, paddingTop: 50, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.textPrimary },
  summaryCard: { margin: 12, backgroundColor: colors.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 12, color: colors.textSecondary, marginBottom: 4 },
  summaryValue: { fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  pnlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pnlLabel: { fontSize: 14, color: colors.textSecondary },
  pnlValue: { fontSize: 20, fontWeight: 'bold', fontFamily: 'monospace' },
  pnlPct: { fontSize: 13, fontFamily: 'monospace' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary, marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  searchBtn: { marginTop: 20, backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  searchBtnText: { color: '#fff', fontWeight: 'bold' },
  stockItem: { backgroundColor: colors.card, borderRadius: 10, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border },
  stockLeft: { flex: 1 },
  stockHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  symbol: { fontSize: 15, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  signal: { fontSize: 11, fontWeight: 'bold', fontFamily: 'monospace' },
  stockName: { fontSize: 11, color: colors.textSecondary, maxWidth: 160, marginBottom: 4 },
  stockMeta: { fontSize: 11, color: colors.textSecondary, fontFamily: 'monospace' },
  stockRight: { alignItems: 'flex-end' },
  currentPrice: { fontSize: 15, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  pnl: { fontSize: 13, fontWeight: '600', fontFamily: 'monospace' },
  pnlPct2: { fontSize: 11, fontFamily: 'monospace' },
  removeBtn: { marginTop: 6, padding: 4 },
});
