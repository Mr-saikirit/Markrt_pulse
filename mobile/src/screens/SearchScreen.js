import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { stockAPI } from '../services/api';
import { colors, getSignalColor } from '../theme';

const NSE_POPULAR = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'BAJFINANCE', 'WIPRO', 'LT', 'MARUTI'];

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (q) => {
    setQuery(q);
    if (!q) { setResults(null); setSuggestions([]); return; }
    setLoading(true);
    try {
      const res = await stockAPI.search(q);
      setResults(res.data.results || []);
      setSuggestions(res.data.suggestions || []);
    } catch {}
    setLoading(false);
  };

  const goToStock = (symbol) => {
    navigation.navigate('StockDetail', { symbol });
    setQuery('');
    setResults(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Search NSE Stocks</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={handleSearch}
            placeholder="Search by symbol or name..."
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity onPress={() => { setQuery(''); setResults(null); }}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />}

      {!query && (
        <View style={styles.popularContainer}>
          <Text style={styles.sectionTitle}>Popular NSE Stocks</Text>
          <View style={styles.chips}>
            {NSE_POPULAR.map(s => (
              <TouchableOpacity key={s} style={styles.chip} onPress={() => goToStock(s)}>
                <Text style={styles.chipText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.sectionTitle}>NSE Suggestions</Text>
          <View style={styles.chips}>
            {suggestions.map(s => (
              <TouchableOpacity key={s} style={[styles.chip, styles.chipAccent]} onPress={() => goToStock(s)}>
                <Text style={[styles.chipText, { color: colors.accent }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {results && (
        <FlatList
          data={results}
          keyExtractor={item => item.id || item.symbol}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.resultItem} onPress={() => goToStock(item.symbol)}>
              <View>
                <Text style={styles.resultSymbol}>{item.symbol}</Text>
                <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.resultPrice}>₹{item.current_price}</Text>
                <Text style={[styles.resultSignal, { color: getSignalColor(item.signal) }]}>{item.signal}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            query && !loading ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No results found.</Text>
                <TouchableOpacity style={styles.lookupBtn} onPress={() => goToStock(query)}>
                  <Text style={styles.lookupBtnText}>Look up "{query.toUpperCase()}" on NSE</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: 16, paddingTop: 50, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.border },
  input: { flex: 1, color: colors.textPrimary, fontSize: 15 },
  popularContainer: { padding: 16 },
  suggestionsContainer: { paddingHorizontal: 16, paddingBottom: 8 },
  sectionTitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: colors.border },
  chipAccent: { borderColor: `${colors.accent}40`, backgroundColor: `${colors.accent}10` },
  chipText: { fontSize: 12, fontWeight: 'bold', color: colors.textSecondary, fontFamily: 'monospace' },
  resultItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, marginHorizontal: 12, marginTop: 8, backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  resultSymbol: { fontSize: 15, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  resultName: { fontSize: 12, color: colors.textSecondary, maxWidth: 180, marginTop: 2 },
  resultPrice: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, fontFamily: 'monospace' },
  resultSignal: { fontSize: 11, fontWeight: 'bold', fontFamily: 'monospace', marginTop: 2 },
  emptyContainer: { alignItems: 'center', paddingTop: 40 },
  emptyText: { color: colors.textSecondary, marginBottom: 12 },
  lookupBtn: { backgroundColor: colors.accentDim, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: `${colors.accent}40` },
  lookupBtnText: { color: colors.accent, fontSize: 13 },
});
