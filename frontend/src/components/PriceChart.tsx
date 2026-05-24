import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import type { PricePoint, NewsEvent, MarketSpec } from '../types';

interface Props {
  data: PricePoint[];
  newsEvents: NewsEvent[];
  market: MarketSpec | null;
}

const CustomTooltip = ({ active, payload, label, sym, dec }: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: number;
  sym: string;
  dec: number;
}) => {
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
        <div key={p.name} style={{ color: p.color, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <span>{p.name}</span>
          <span>{sym}{p.value.toFixed(dec)}</span>
        </div>
      ))}
    </div>
  );
};

export function PriceChart({ data, newsEvents, market }: Props) {
  const sym = market?.currency_sym ?? '$';
  const dec = (market?.price_decimals ?? 2) + 1;
  const hasData = data.length > 1;

  // Domain with padding
  const prices = data.flatMap(d => [d.bid, d.ask]);
  const minP = prices.length ? Math.min(...prices) * 0.9995 : 0;
  const maxP = prices.length ? Math.max(...prices) * 1.0005 : 1;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="panel-header">
        <span>Price &amp; Quotes</span>
        <div style={{ display: 'flex', gap: 16, fontSize: 10, fontFamily: 'var(--font-mono)' }}>
          <span style={{ color: '#00D97E' }}>── BID</span>
          <span style={{ color: '#2196F3' }}>── MID</span>
          <span style={{ color: '#FF4757' }}>── ASK</span>
          <span style={{ color: '#9C27B0' }}>-- RESV</span>
        </div>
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
            Awaiting price data…
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="t"
                tickFormatter={v => v.toFixed(2)}
                tick={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                stroke="var(--border)"
              />
              <YAxis
                domain={[minP, maxP]}
                tickFormatter={v => `${sym}${v.toFixed(dec)}`}
                tick={{ fontSize: 9, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
                stroke="var(--border)"
                width={70}
              />
              <Tooltip content={<CustomTooltip sym={sym} dec={dec} />} />

              {/* News shocks */}
              {newsEvents.map((evt, i) => (
                <ReferenceLine
                  key={i}
                  x={evt.t}
                  stroke={evt.sentiment === 'bear' ? '#FF4757' : evt.sentiment === 'bull' ? '#00D97E' : '#FFB300'}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              ))}

              {/* Reservation price */}
              <Line
                type="monotone"
                dataKey="reservation"
                stroke="#9C27B0"
                strokeWidth={1}
                dot={false}
                name="Reservation"
                strokeDasharray="6 3"
              />
              {/* Bid */}
              <Line
                type="monotone"
                dataKey="bid"
                stroke="#00D97E"
                strokeWidth={1.5}
                dot={false}
                name="Bid"
                strokeDasharray="4 2"
              />
              {/* Mid */}
              <Line
                type="monotone"
                dataKey="s"
                stroke="#2196F3"
                strokeWidth={2}
                dot={false}
                name="Mid"
              />
              {/* Ask */}
              <Line
                type="monotone"
                dataKey="ask"
                stroke="#FF4757"
                strokeWidth={1.5}
                dot={false}
                name="Ask"
                strokeDasharray="4 2"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
