export const colors = {
  bg: '#0f172a',
  card: '#1e293b',
  cardHover: '#263347',
  border: '#334155',
  textPrimary: '#f1f5f9',
  textSecondary: '#94a3b8',
  buy: '#22c55e',
  buyDim: 'rgba(34, 197, 94, 0.1)',
  sell: '#ef4444',
  sellDim: 'rgba(239, 68, 68, 0.1)',
  hold: '#f59e0b',
  holdDim: 'rgba(245, 158, 11, 0.1)',
  accent: '#3b82f6',
  accentDim: 'rgba(59, 130, 246, 0.1)',
};

export const typography = {
  xs: 11,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
};

export const getSignalColor = (signal) => {
  switch(signal) {
    case 'BUY': return colors.buy;
    case 'SELL': return colors.sell;
    default: return colors.hold;
  }
};

export const getSignalBgColor = (signal) => {
  switch(signal) {
    case 'BUY': return colors.buyDim;
    case 'SELL': return colors.sellDim;
    default: return colors.holdDim;
  }
};
