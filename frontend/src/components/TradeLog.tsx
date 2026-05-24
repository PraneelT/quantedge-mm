import type { Trade, MarketSpec } from '../types';

interface Props {
  trades: Trade[];
  market: MarketSpec | null;
}

export function TradeLog({ trades, market }: Props) {
  const sym = market?.currency_sym ?? '$';
  const dec = (market?.price_decimals ?? 2) + 2;

  const totalTrades = trades.length;
  const winningTrades = trades.filter(t => t.pnl_delta > 0).length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades * 100).toFixed(1) : '—';
  const avgPnl = totalTrades > 0
    ? (trades.reduce((s, t) => s + t.pnl_delta, 0) / totalTrades)
    : 0;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="panel-header">
        <span>Trade Log</span>
        <div style={{ display: 'flex', gap: 12, fontFamily: 'var(--font-mono)', fontSize: 10 }}>
          <span style={{ color: 'var(--cyan)' }}>{totalTrades} fills</span>
          <span style={{ color: 'var(--green)' }}>WR: {winRate}%</span>
          <span style={{ color: avgPnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
            Avg: {sym}{avgPnl >= 0 ? '+' : ''}{avgPnl.toFixed(3)}
          </span>
        </div>
      </div>

      {/* Column headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '50px 50px 90px 75px 75px',
        padding: '4px 10px',
        fontSize: 9,
        color: 'var(--text-dim)',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        borderBottom: '1px solid var(--border)',
        fontFamily: 'var(--font-mono)',
        flexShrink: 0,
      }}>
        <span>t</span>
        <span>Side</span>
        <span style={{ textAlign: 'right' }}>Price</span>
        <span style={{ textAlign: 'right' }}>Edge</span>
        <span style={{ textAlign: 'right' }}>Inv Δ</span>
      </div>

      {/* Trade rows */}
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {trades.length === 0 ? (
          <div style={{
            padding: '16px',
            textAlign: 'center',
            color: 'var(--text-dim)',
            fontSize: 11,
            fontFamily: 'var(--font-mono)',
          }}>
            No trades yet
          </div>
        ) : (
          trades.slice(0, 50).map((t, i) => {
            const isBuy = t.side === 'BUY';
            const isWin = t.pnl_delta > 0;
            return (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '50px 50px 90px 75px 75px',
                  padding: '3px 10px',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  borderBottom: '1px solid var(--border)',
                  animation: i === 0 ? 'fadeIn 0.2s ease' : undefined,
                  background: i === 0 ? (isBuy ? 'rgba(0,217,126,0.04)' : 'rgba(255,71,87,0.04)') : 'transparent',
                }}
              >
                <span style={{ color: 'var(--text-dim)' }}>{t.t.toFixed(2)}</span>
                <span style={{
                  fontWeight: 700,
                  color: isBuy ? 'var(--green)' : 'var(--red)',
                  letterSpacing: '0.04em',
                }}>
                  {t.side}
                </span>
                <span style={{ color: 'var(--text-primary)', textAlign: 'right' }}>
                  {sym}{t.price.toFixed(dec)}
                </span>
                <span style={{
                  color: isWin ? 'var(--green)' : 'var(--red)',
                  textAlign: 'right',
                }}>
                  {t.pnl_delta >= 0 ? '+' : ''}{t.pnl_delta.toFixed(3)}
                </span>
                <span style={{
                  color: t.inventory_delta > 0 ? 'var(--green)' : 'var(--red)',
                  textAlign: 'right',
                }}>
                  {t.inventory_delta > 0 ? '+1' : '−1'}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
