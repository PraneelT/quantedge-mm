import { useState, useEffect } from 'react';
import type { MarketSpec } from '../types';

interface Props {
  market: MarketSpec | null;
}

function pad(n: number) { return String(n).padStart(2, '0'); }

function getIST(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
}

function getSessionStatus(open: string, close: string): { status: 'OPEN' | 'CLOSED' | 'PRE-MARKET'; minutesTo: number } {
  const ist = getIST();
  const h = ist.getHours(), m = ist.getMinutes();
  const cur = h * 60 + m;

  if (open === '00:00' && close === '23:59') return { status: 'OPEN', minutesTo: 0 };

  const [oh, om] = open.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  const openMin = oh * 60 + om;
  const closeMin = ch * 60 + cm;

  if (openMin > closeMin) {
    if (cur >= openMin || cur < closeMin) return { status: 'OPEN', minutesTo: closeMin - cur < 0 ? closeMin + 1440 - cur : closeMin - cur };
    return { status: 'CLOSED', minutesTo: openMin - cur };
  }

  if (cur >= openMin && cur < closeMin) return { status: 'OPEN', minutesTo: closeMin - cur };
  if (cur >= openMin - 30 && cur < openMin) return { status: 'PRE-MARKET', minutesTo: openMin - cur };
  return { status: 'CLOSED', minutesTo: cur < openMin ? openMin - cur : openMin + 1440 - cur };
}

interface TZTime { label: string; tz: string; abbr: string; }
const TIMEZONES: TZTime[] = [
  { label: 'IST', tz: 'Asia/Kolkata', abbr: 'IST' },
  { label: 'EST', tz: 'America/New_York', abbr: 'EST' },
  { label: 'GMT', tz: 'Europe/London', abbr: 'GMT' },
  { label: 'SGT', tz: 'Asia/Singapore', abbr: 'SGT' },
];

function formatTZ(tz: string): string {
  const now = new Date();
  const t = new Date(now.toLocaleString('en-US', { timeZone: tz }));
  return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

export function SessionClock({ market }: Props) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const ist = getIST();
  const timeStr = `${pad(ist.getHours())}:${pad(ist.getMinutes())}:${pad(ist.getSeconds())}`;

  const { status, minutesTo } = market
    ? getSessionStatus(market.session_open, market.session_close)
    : { status: 'CLOSED' as const, minutesTo: 0 };

  const statusColor = status === 'OPEN' ? 'var(--green)' : status === 'PRE-MARKET' ? 'var(--amber)' : 'var(--text-dim)';
  const statusDot = status === 'OPEN' ? 'dot-green' : status === 'PRE-MARKET' ? 'dot-amber' : 'dot-grey';

  const minsLabel = status === 'OPEN'
    ? `closes in ${minutesTo}m`
    : status === 'CLOSED' && minutesTo > 0
    ? `opens in ${minutesTo}m`
    : status === 'PRE-MARKET'
    ? `opens in ${minutesTo}m`
    : '';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
      {/* IST clock */}
      <div style={{ display: 'flex', flex: 'column', gap: 2 }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--text-primary)',
          letterSpacing: '0.05em',
        }}>
          {timeStr}
        </span>
        <span style={{ fontSize: 9, color: 'var(--text-dim)', marginLeft: 2 }}>IST</span>
      </div>

      {/* Session status */}
      {market && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className={`dot ${statusDot}`} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: statusColor, letterSpacing: '0.06em' }}>
              {status}
            </div>
            {minsLabel && (
              <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                {minsLabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Multi-timezone row */}
      <div style={{ display: 'flex', gap: 10, borderLeft: '1px solid var(--border)', paddingLeft: 12 }}>
        {TIMEZONES.map(tz => (
          <div key={tz.label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.06em', marginBottom: 1 }}>
              {tz.label}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
              {formatTZ(tz.tz)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
