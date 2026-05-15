import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { stockAPI, portfolioAPI } from '../services/api';
import { colors, getSignalColor, getSignalBgColor } from '../theme';

function MetricBox({ label, value, valueColor }) {
  return (
    <View style={styles.metricBox}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, valueColor && { color: valueColor }]}>{value}</Text>
    </View>
  );
}

export default function StockDetailScreen({ route, navigation }) {
  const { symbol } = route.params;
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: symbol });
    load();
  }, [symbol]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await stockAPI.getStock(symbol);
      setStock(res.data);
      setBuyPrice(res.data.current_price?.toString());
    } catch {}
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!quantity || !buyPrice) { Alert.alert('Error', 'Fill all fields'); return; }
    setAdding(true);
    try {
      await portfolioAPI.add({ symbol, quantity: parseFloat(quantity), buy_price: parseFloat(buyPrice) });
      Alert.alert('Success', `${symbol} added to portfolio!`);
      setAddModal(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.detail || 'Failed to add');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={colors.accent} /></View>;
  }

  if (!stock) {
    return <View style={styles.loading}><Text style={{ color: colors.textSecondary }}>Stock not found</Text></View>;
  }

  const sigColor = getSignalColor(stock.signal);
  const sigBg = getSignalBgColor(stock.signal);
  const isUp = stock.price_change_pct >= 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {/* Price Header */}
      <View style={styles.priceHeader}>
        <View>
          <Text style={styles.companyName}>{stock.name}</Text>
          <Text style={styles.priceValue}>₹{stock.current_price?.toLocaleString('en-IN')}</Text>
          <Text style={[styles.priceChange, { color: isUp ? colors.buy : colors.sell }]}>
            {isUp ? '+' : ''}{stock.price_change?.toFixed(2)} ({isUp ? '+' : ''}{stock.price_change_pct?.toFixed(2)}%)
          </Text>
        </View>
        <View style={[styles.signalBox, { backgroundColor: sigBg, borderColor: `${sigColor}40` }]}>
          <Text style={[styles.signalLabel, { color: sigColor }]}>SIGNAL</Text>
          <Text style={[styles.signalValue, { color: sigColor }]}>{stock.signal}</Text>
          <Text style={[styles.confidenceText, { color: sigColor }]}>{stock.confidence}%</Text>
        </View>
      </View>

      {/* Target & SL */}
      <View style={styles.targetRow}>
        <View style={[styles.targetCard, { backgroundColor: colors.buyDim, borderColor: `${colors.buy}30` }]}>
          <Ionicons name="flag" size={16} color={colors.buy} />
          <Text style={styles.targetLabel}>Target</Text>
          <Text style={[styles.targetValue, { color: colors.buy }]}>₹{stock.target?.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[styles.targetCard, { backgroundColor: colors.sellDim, borderColor: `${colors.sell}30` }]}>
          <Ionicons name="shield" size={16} color={colors.sell} />
          <Text style={styles.targetLabel}>Stop Loss</Text>
          <Text style={[styles.targetValue, { color: colors.sell }]}>₹{stock.stop_loss?.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Reasons */}
      {stock.signal_reasons?.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📊 Analysis</Text>
          {stock.signal_reasons.map((r, i) => (
            <View key={i} style={styles.reasonRow}>
              <View style={[styles.reasonDot, { 
                backgroundColor: r.includes('bullish') ? colors.buy : r.includes('bearish') ? colors.sell : colors.hold 
              }]} />
              <Text style={styles.reasonText}>{r}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Technical Indicators */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔬 Technical Indicators</Text>
        <View style={styles.metricsGrid}>
          <MetricBox label="RSI (14)" value={stock.rsi?.toFixed(1)} valueColor={stock.rsi < 30 ? colors.buy : stock.rsi > 70 ? colors.sell : null} />
          <MetricBox label="MACD" value={stock.macd?.toFixed(2)} valueColor={stock.macd > 0 ? colors.buy : colors.sell} />
          <MetricBox label="MA 50" value={`₹${stock.moving_average_50?.toFixed(0)}`} />
          <MetricBox label="MA 200" value={`₹${stock.moving_average_200?.toFixed(0)}`} />
          <MetricBox label="BB Upper" value={`₹${stock.bollinger_upper?.toFixed(0)}`} />
          <MetricBox label="BB Lower" value={`₹${stock.bollinger_lower?.toFixed(0)}`} />
          <MetricBox label="52W High" value={`₹${stock.fifty_two_week_high?.toFixed(0)}`} />
          <MetricBox label="52W Low" value={`₹${stock.fifty_two_week_low?.toFixed(0)}`} />
        </View>
      </View>

      {/* Action Buttons */}
      <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.addBtnText}>Add to Portfolio</Text>
      </TouchableOpacity>

      {/* Add Modal */}
      <Modal visible={addModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add {symbol} to Portfolio</Text>
            
            <Text style={styles.label}>Quantity (Shares)</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity}
              placeholder="e.g. 10" placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad" />
            
            <Text style={styles.label}>Buy Price (₹)</Text>
            <TextInput style={styles.input} value={buyPrice} onChangeText={setBuyPrice}
              keyboardType="decimal-pad" placeholderTextColor={colors.textSecondary} />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalAddBtn} onPress={handleAdd} disabled={adding}>
                {adding ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.modalAddText}>Add</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  priceHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  companyName: { fontSize: 13, color: colors.textSecondary, marginBottom: 4, maxWidth: 180 },
  priceValue: { fontSize: 26, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  priceChange: { fontSize: 13, fontWeight: '600', fontFamily: 'monospace', marginTop: 2 },
  signalBox: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1 },
  signalLabel: { fontSize: 10, fontWeight: 'bold', opacity: 0.7 },
  signalValue: { fontSize: 22, fontWeight: 'bold', fontFamily: 'monospace' },
  confidenceText: { fontSize: 12, fontWeight: '600', fontFamily: 'monospace', opacity: 0.8 },
  targetRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  targetCard: { flex: 1, borderRadius: 10, padding: 12, borderWidth: 1, alignItems: 'center' },
  targetLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  targetValue: { fontSize: 16, fontWeight: 'bold', fontFamily: 'monospace', marginTop: 2 },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 14, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  reasonDot: { width: 6, height: 6, borderRadius: 3 },
  reasonText: { fontSize: 12, color: colors.textPrimary, flex: 1 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricBox: { backgroundColor: colors.bg, borderRadius: 8, padding: 10, width: '47%', borderWidth: 1, borderColor: colors.border },
  metricLabel: { fontSize: 10, color: colors.textSecondary, marginBottom: 4 },
  metricValue: { fontSize: 14, fontWeight: 'bold', color: colors.textPrimary, fontFamily: 'monospace' },
  addBtn: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 20 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 20 },
  label: { fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: colors.textPrimary, fontSize: 15, marginBottom: 16 },
  modalButtons: { flexDirection: 'row', gap: 10 },
  modalAddBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  modalAddText: { color: '#fff', fontWeight: 'bold' },
  cancelBtn: { backgroundColor: colors.bg, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 20, borderWidth: 1, borderColor: colors.border },
  cancelText: { color: colors.textSecondary },
});
