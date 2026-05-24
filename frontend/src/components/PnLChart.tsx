import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import type { PnLPoint, NewsEvent, MarketSpec } from '../types';

interface Props {
  data: PnLPoint[];
  newsEvents: NewsEvent[];
  market: MarketSpec | null;
}

const CustomTooltip = ({ active, payload, label, sym }: { active?: boolean; payload?: { value: number; name: string }[]; label?: number; sym: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-surface-2)',
      border: '1px solid var(--border)',
      padding: '8px 12px',
      borderRadius: 4,
      fontFamily: 'var(--font-mono)',
      fontSize: 11,
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4, fontSize: 10 }}>t = {label?.toFixed(3)}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.value >= 0 ? 'var(--green)' : 'var(--red)' }}>
          {p.name}: {sym}{p.value >= 0 ? '+' : ''}{p.value.toFixed(2)}
        </div>
      ))}
    </div>
  );
};

export function PnLChart({ data, newsEvents, market }: Props) {
  const sym = market?.currency_sym ?? '$';
  const hasData = data.length > 1;

  const latestTotal = data[data.length - 1]?.total ?? 0;
  const isPositive = latestTotal >= 0;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="panel-header">
        <span>P&amp;L — Cumulative</span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 12,
          color: isPositive ? 'var(--green)' : 'var(--red)',
          fontWeight: 600,
        }}>
          {isPositive ? '+' : ''}{sym}{latestTotal.toFixed(2)}
        </span>
      </div>

      <div style={{ flex: 1, padding: '8px 4px 4px 0', minHeight: 0 }}>
        {!hasData ? (
          <div style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: 11,
            fontFamily: 'var(--font-mono)',
          }}>
            Awaiting tick data…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 4 }}>
              <defs>
                <linearGradient id="pnlGradientPos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00D97E" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00D97E" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pnlGradientNeg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4757" stopOpacity={0} />
                  <stop offset="95%" stopColor="#FF4757" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="t"
                tickFormatter={v => v.toFixed(2)}
                tick={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                stroke="var(--border)"
              />
              <YAxis
                tickFormatter={v => `${sym}${v.toFixed(0)}`}
                tick={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                stroke="var(--border)"
                width={55}
              />
              <Tooltip content={<CustomTooltip sym={sym} />} />

              {/* Zero line */}
              <ReferenceLine y={0} stroke="var(--border-bright)" strokeDasharray="4 4" strokeWidth={1} />

              {/* News event vertical lines */}
              {newsEvents.map((evt, i) => (
                <ReferenceLine
                  key={i}
                  x={evt.t}
                  stroke={evt.sentiment === 'bear' ? 'var(--red)' : evt.sentiment === 'bull' ? 'var(--green)' : 'var(--amber)'}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                  label={{ value: '⚡', position: 'top', fontSize: 10 }}
                />
              ))}

              {/* Realised P&L */}
              <Line
                type="monotone"
                dataKey="realised"
                stroke="#546E7A"
                strokeWidth={1}
                dot={false}
                name="Realised"
                strokeDasharray="4 4"
              />

              {/* Total P&L area */}
              <Area
                type="monotone"
                dataKey="total"
                stroke={isPositive ? '#00D97E' : '#FF4757'}
                strokeWidth={2}
                fill={isPositive ? 'url(#pnlGradientPos)' : 'url(#pnlGradientNeg)'}
                dot={false}
                name="Total P&L"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
