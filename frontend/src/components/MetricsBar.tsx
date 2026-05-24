import { useRef, useEffect, useState } from 'react';
import type { TickData, MarketSpec } from '../types';

interface Props {
  tick: TickData | null;
  market: MarketSpec | null;
}

interface MetricTile {
  label: string;
  value: string;
  color?: string;
  flash?: 'pos' | 'neg';
}

function usePrevious<T>(val: T): T | undefined {
  const ref = useRef<T>();
  useEffect(() => { ref.current = val; });
  return ref.current;
}

function MetricCell({ label, value, color, flash }: MetricTile) {
  const [flashClass, setFlashClass] = useState('');
  const prev = usePrevious(value);

  useEffect(() => {
    if (prev !== undefined && prev !== value && flash) {
      const cls = flash === 'pos' ? 'flash-green' : 'flash-red';
      setFlashClass(cls);
      const t = setTimeout(() => setFlashClass(''), 300);
      return () => clearTimeout(t);
    }
  }, [value, prev, flash]);

  return (
    <div
      className={flashClass}
      style={{
        padding: '0 14px',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 2,
        minWidth: 'max-content',
        flexShrink: 0,
        height: '100%',
        transition: 'background 0.3s',
      }}
    >
      <span style={{
        fontSize: 9,
        fontFamily: 'var(--font-ui)',
        color: 'var(--text-dim)',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      }}>
        {label}
      </span>
      <span style={{
        fontSize: 12,
        fontFamily: 'var(--font-mono)',
        fontWeight: 600,
        color: color ?? 'var(--text-primary)',
        whiteSpace: 'nowrap',
      }}>
        {value}
      </span>
    </div>
  );
}

export function MetricsBar({ tick, market }: Props) {
  if (!tick || !market) {
    return (
      <div className="app-metrics" style={{ color: 'var(--text-dim)', fontSize: 11, paddingLeft: 16, fontFamily: 'var(--font-mono)' }}>
        Select a market and start simulation to see live metrics
      </div>
    );
  }

  const sym = market.currency_sym;
  const dec = market.price_decimals;

  const totalColor = tick.total_pnl >= 0 ? 'var(--green)' : 'var(--red)';
  const realisedColor = tick.realised_pnl >= 0 ? 'var(--green)' : 'var(--red)';
  const invColor = tick.inventory > 0 ? 'var(--red)' : tick.inventory < 0 ? 'var(--green)' : 'var(--text-secondary)';

  const tiles: MetricTile[] = [
    {
      label: 'Mid Price',
      value: `${sym}${tick.s.toFixed(dec + 1)}`,
      color: 'var(--blue)',
      flash: 'pos',
    },
    {
      label: 'Bid',
      value: `${sym}${tick.bid.toFixed(dec + 1)}`,
      color: 'var(--green)',
    },
    {
      label: 'Ask',
      value: `${sym}${tick.ask.toFixed(dec + 1)}`,
      color: 'var(--red)',
    },
    {
      label: 'Spread',
      value: `${tick.spread_bps.toFixed(1)} bps`,
      color: 'var(--amber)',
    },
    {
      label: 'Inventory',
      value: tick.inventory > 0 ? `+${tick.inventory}` : String(tick.inventory),
      color: invColor,
      flash: tick.inventory > 0 ? 'neg' : 'pos',
    },
    {
      label: 'Realised P&L',
      value: `${sym}${tick.realised_pnl >= 0 ? '+' : ''}${tick.realised_pnl.toFixed(2)}`,
      color: realisedColor,
      flash: tick.realised_pnl >= 0 ? 'pos' : 'neg',
    },
    {
      label: 'Unrealised P&L',
      value: `${sym}${tick.unrealised_pnl >= 0 ? '+' : ''}${tick.unrealised_pnl.toFixed(2)}`,
      color: tick.unrealised_pnl >= 0 ? 'var(--green)' : 'var(--red)',
    },
    {
      label: 'Total P&L',
      value: `${sym}${tick.total_pnl >= 0 ? '+' : ''}${tick.total_pnl.toFixed(2)}`,
      color: totalColor,
      flash: tick.total_pnl >= 0 ? 'pos' : 'neg',
    },
    {
      label: 'Sharpe (ann.)',
      value: tick.sharpe !== null ? tick.sharpe.toFixed(2) : '—',
      color: tick.sharpe !== null
        ? tick.sharpe > 1 ? 'var(--green)' : tick.sharpe < 0 ? 'var(--red)' : 'var(--amber)'
        : 'var(--text-muted)',
    },
    {
      label: 'Max DD',
      value: `${sym}${tick.max_dd.toFixed(2)}`,
      color: tick.max_dd > 0 ? 'var(--red)' : 'var(--text-secondary)',
    },
    {
      label: 'Trades',
      value: String(tick.trade_count),
      color: 'var(--cyan)',
    },
    {
      label: 'Fill Rate',
      value: `${tick.fill_rate.toFixed(1)}%`,
      color: 'var(--text-secondary)',
    },
    {
      label: 'σ (current)',
      value: tick.sigma.toFixed(4),
      color: 'var(--amber)',
    },
    {
      label: 'Time t',
      value: tick.t.toFixed(3),
      color: 'var(--text-muted)',
    },
  ];

  return (
    <div className="app-metrics" style={{ display: 'flex', alignItems: 'stretch', paddingLeft: 0 }}>
      {tiles.map(t => (
        <MetricCell key={t.label} {...t} />
      ))}
    </div>
  );
}
