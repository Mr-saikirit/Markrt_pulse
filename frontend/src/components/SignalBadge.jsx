export function SignalBadge({ signal, size = 'sm' }) {
  const classes = {
    BUY: 'bg-buy/10 text-buy border-buy/30',
    SELL: 'bg-sell/10 text-sell border-sell/30',
    HOLD: 'bg-hold/10 text-hold border-hold/30',
  };
  
  const padding = size === 'lg' ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs';
  
  return (
    <span className={`inline-flex items-center rounded-full border font-mono font-bold uppercase tracking-wider ${padding} ${classes[signal] || classes.HOLD}`}>
      {signal}
    </span>
  );
}

export function ConfidenceBar({ value }) {
  const color = value >= 70 ? 'bg-buy' : value >= 50 ? 'bg-hold' : 'bg-sell';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-border rounded-full h-1.5">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs font-mono text-text-secondary w-8">{value}%</span>
    </div>
  );
}
