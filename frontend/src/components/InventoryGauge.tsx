interface Props {
  inventory: number;
  limit?: number;
}

export function InventoryGauge({ inventory, limit = 10 }: Props) {
  const pct = (inventory / limit) * 50 + 50;  // 0 = full short, 100 = full long, 50 = flat
  const absPct = Math.abs(inventory) / limit;
  const nearLimit = Math.abs(inventory) >= 8;

  const barColor = inventory > 0
    ? `rgba(255, 71, 87, ${0.4 + absPct * 0.6})`   // red for long (want to sell)
    : inventory < 0
    ? `rgba(0, 217, 126, ${0.4 + absPct * 0.6})`   // green for short (want to buy)
    : 'var(--border-bright)';

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="panel-header">
        <span>Inventory</span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          fontWeight: 700,
          color: inventory > 0 ? 'var(--red)' : inventory < 0 ? 'var(--green)' : 'var(--text-muted)',
          animation: nearLimit ? 'pulse-red 1s infinite' : undefined,
        }}>
          {inventory > 0 ? '+' : ''}{inventory} / {limit}
        </span>
      </div>

      <div style={{ padding: '10px 14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
        {/* Labels */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-dim)',
        }}>
          <span>−{limit} (MAX SHORT)</span>
          <span>FLAT</span>
          <span>+{limit} (MAX LONG)</span>
        </div>

        {/* Bar track */}
        <div style={{
          position: 'relative',
          height: 20,
          background: 'var(--bg-surface-3)',
          borderRadius: 2,
          overflow: 'hidden',
          border: nearLimit ? '1px solid var(--red)' : '1px solid var(--border)',
          transition: 'border-color 0.3s',
        }}>
          {/* Center line */}
          <div style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            bottom: 0,
            width: 1,
            background: 'var(--border-bright)',
            transform: 'translateX(-50%)',
          }} />

          {/* Fill bar */}
          <div style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: inventory >= 0 ? '50%' : `${pct}%`,
            right: inventory <= 0 ? '50%' : `${100 - pct}%`,
            background: barColor,
            transition: 'all 0.2s ease',
            animation: nearLimit ? 'pulse-red 1s infinite' : undefined,
          }} />

          {/* Position indicator */}
          <div style={{
            position: 'absolute',
            left: `${pct}%`,
            top: '50%',
            width: 10,
            height: 10,
            background: inventory === 0 ? 'var(--text-muted)' : inventory > 0 ? 'var(--red)' : 'var(--green)',
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            border: '2px solid var(--bg-base)',
            transition: 'left 0.2s ease',
            zIndex: 2,
          }} />
        </div>

        {/* Tick marks */}
        <div style={{
          position: 'relative',
          height: 8,
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0 2px',
        }}>
          {Array.from({ length: 21 }, (_, i) => i - 10).map(v => (
            <div
              key={v}
              style={{
                width: 1,
                height: v % 5 === 0 ? 8 : 4,
                background: v === 0 ? 'var(--border-bright)' : 'var(--border)',
                marginTop: v % 5 === 0 ? 0 : 4,
                flexShrink: 0,
              }}
            />
          ))}
        </div>

        {/* Warning */}
        {nearLimit && (
          <div style={{
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            color: 'var(--red)',
            textAlign: 'center',
            letterSpacing: '0.08em',
            animation: 'blink 0.8s infinite',
          }}>
            ⚠ INVENTORY LIMIT APPROACHING — {(absPct * 100).toFixed(0)}% UTILIZED
          </div>
        )}
      </div>
    </div>
  );
}
