import { useRef, useEffect } from 'react';
import type { OrderBook as OB, MarketSpec } from '../types';

interface Props {
  orderbook: OB | null;
  bid: number;
  ask: number;
  spread: number;
  spreadBps: number;
  market: MarketSpec | null;
}

function fmt(n: number, decimals: number): string {
  return n.toFixed(decimals + 2);
}

function fmtSize(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function OrderBook({ orderbook, bid, ask, spread, spreadBps, market }: Props) {
  const decimals = market?.price_decimals ?? 2;
  const sym = market?.currency_sym ?? '$';
  const prevBid = useRef(bid);
  const prevAsk = useRef(ask);

  const bidChanged = bid !== prevBid.current;
  const askChanged = ask !== prevAsk.current;
  useEffect(() => { prevBid.current = bid; prevAsk.current = ask; });

  if (!orderbook) {
    return (
      <div className="panel" style={{ flex: 1 }}>
        <div className="panel-header"><span>Order Book</span></div>
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 11 }}>
          Start simulation to see order book
        </div>
      </div>
    );
  }

  const maxSize = Math.max(
    ...orderbook.asks.map(a => a.size),
    ...orderbook.bids.map(b => b.size),
    1,
  );

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <span>Level 2 Order Book</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          {sym} {fmt(spread, decimals)} / {spreadBps.toFixed(1)} bps
        </span>
      </div>

      {/* Column headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 80px 70px',
        padding: '4px 10px',
        fontSize: 9,
        color: 'var(--text-dim)',
        letterSpacing: '0.08em',
        borderBottom: '1px solid var(--border)',
        fontFamily: 'var(--font-mono)',
        textTransform: 'uppercase',
      }}>
        <span>Size</span>
        <span style={{ textAlign: 'right' }}>Price</span>
        <span style={{ textAlign: 'right' }}>Orders</span>
      </div>

      {/* Asks (reversed — best ask at bottom) */}
      {[...orderbook.asks].reverse().map((level, i) => {
        const pct = (level.size / maxSize) * 100;
        const isTop = i === orderbook.asks.length - 1;
        return (
          <div
            key={`ask-${i}`}
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 80px 70px',
              padding: '3px 10px',
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              borderBottom: isTop ? '1px solid rgba(255,71,87,0.2)' : '1px solid var(--border)',
              animation: askChanged && isTop ? 'flashRed 0.3s ease' : undefined,
            }}
          >
            {/* Volume bar */}
            <div style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
              width: `${pct}%`,
              background: 'rgba(255, 71, 87, 0.06)',
              pointerEvents: 'none',
            }} />
            <span style={{ color: 'var(--text-muted)', zIndex: 1 }}>{fmtSize(level.size)}</span>
            <span style={{ color: 'var(--red)', textAlign: 'right', zIndex: 1 }}>{fmt(level.price, decimals)}</span>
            <span style={{ color: 'var(--text-dim)', textAlign: 'right', zIndex: 1 }}>{Math.floor(Math.random() * 5) + 1}</span>
          </div>
        );
      })}

      {/* Spread row */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        padding: '5px 10px',
        background: 'var(--bg-surface-3)',
        borderTop: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
      }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          SPREAD
        </span>
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--amber)' }}>
          {sym}{fmt(spread, decimals)}
        </span>
        <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)' }}>
          {spreadBps.toFixed(1)} bps
        </span>
      </div>

      {/* Bids */}
      {orderbook.bids.map((level, i) => {
        const pct = (level.size / maxSize) * 100;
        const isTop = i === 0;
        return (
          <div
            key={`bid-${i}`}
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: '1fr 80px 70px',
              padding: '3px 10px',
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              borderBottom: '1px solid var(--border)',
              animation: bidChanged && isTop ? 'flashGreen 0.3s ease' : undefined,
            }}
          >
            <div style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
              width: `${pct}%`,
              background: 'rgba(0, 217, 126, 0.06)',
              pointerEvents: 'none',
            }} />
            <span style={{ color: 'var(--text-muted)', zIndex: 1 }}>{fmtSize(level.size)}</span>
            <span style={{ color: 'var(--green)', textAlign: 'right', zIndex: 1 }}>{fmt(level.price, decimals)}</span>
            <span style={{ color: 'var(--text-dim)', textAlign: 'right', zIndex: 1 }}>{Math.floor(Math.random() * 5) + 1}</span>
          </div>
        );
      })}
    </div>
  );
}
