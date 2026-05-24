import { useState, useEffect, useMemo } from 'react';
import type { MarketSpec } from '../types';

const API = '';

interface Props {
  onSelect: (market: MarketSpec) => void;
  selected: MarketSpec | null;
  disabled?: boolean;
}

const COUNTRY_LABELS: Record<string, { label: string; flag: string }> = {
  IN:     { label: 'INDIA', flag: '🇮🇳' },
  US:     { label: 'US', flag: '🇺🇸' },
  EU:     { label: 'EUROPE', flag: '🇪🇺' },
  GLOBAL: { label: 'GLOBAL', flag: '🌐' },
};

const ASSET_COLORS: Record<string, string> = {
  equity:    '#2196F3',
  futures:   '#9C27B0',
  commodity: '#FFB300',
  currency:  '#00BCD4',
  crypto:    '#FF9800',
  forex:     '#4CAF50',
};

function isSessionOpen(open: string, close: string): 'OPEN' | 'CLOSED' | 'PRE-MARKET' {
  const now = new Date();
  // Convert to IST (UTC+5:30)
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const h = ist.getHours(), m = ist.getMinutes();
  const cur = h * 60 + m;

  // Handle 24h markets
  if (open === '00:00' && close === '23:59') return 'OPEN';

  const [oh, om] = open.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  const openMin = oh * 60 + om;
  const closeMin = ch * 60 + cm;

  // Handle overnight sessions (CME: 18:00–17:00 next day)
  if (openMin > closeMin) {
    if (cur >= openMin || cur < closeMin) return 'OPEN';
    if (cur < openMin && cur >= closeMin - 30) return 'PRE-MARKET';
    return 'CLOSED';
  }

  if (cur >= openMin && cur < closeMin) return 'OPEN';
  if (cur >= openMin - 30 && cur < openMin) return 'PRE-MARKET';
  return 'CLOSED';
}

export function MarketSelector({ onSelect, selected, disabled }: Props) {
  const [markets, setMarkets] = useState<MarketSpec[]>([]);
  const [activeCountry, setActiveCountry] = useState<string>('IN');
  const [activeType, setActiveType] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/markets/`)
      .then(r => r.json())
      .then(data => { setMarkets(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const countries = useMemo(() =>
    Array.from(new Set(markets.map(m => m.country))),
    [markets]
  );

  const filtered = useMemo(() => {
    let ms = markets.filter(m => m.country === activeCountry);
    if (activeType !== 'ALL') ms = ms.filter(m => m.asset_type === activeType);
    if (search.trim()) {
      const q = search.toLowerCase();
      ms = ms.filter(m =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.exchange.toLowerCase().includes(q)
      );
    }
    return ms;
  }, [markets, activeCountry, activeType, search]);

  const types = useMemo(() => {
    const inCountry = markets.filter(m => m.country === activeCountry);
    return ['ALL', ...Array.from(new Set(inCountry.map(m => m.asset_type)))];
  }, [markets, activeCountry]);

  const fmtPrice = (m: MarketSpec) => {
    const n = m.default_price;
    if (n >= 1000) return n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    return n.toFixed(m.price_decimals);
  };

  if (loading) return (
    <div className="panel" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>Loading markets…</span>
    </div>
  );

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="panel-header">
        <span>Market Selector</span>
        <span style={{ color: 'var(--green)' }}>{markets.length} instruments</span>
      </div>

      {/* Search */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
        <input
          type="text"
          placeholder="Search symbol, name, exchange…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ fontSize: 11 }}
        />
      </div>

      {/* Country tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {countries.map(c => {
          const info = COUNTRY_LABELS[c] || { label: c, flag: '' };
          return (
            <button
              key={c}
              onClick={() => { setActiveCountry(c); setActiveType('ALL'); }}
              style={{
                flex: 1,
                padding: '7px 4px',
                background: activeCountry === c ? 'var(--bg-surface-3)' : 'transparent',
                color: activeCountry === c ? 'var(--text-primary)' : 'var(--text-muted)',
                borderBottom: activeCountry === c ? '2px solid var(--green)' : '2px solid transparent',
                fontSize: 10,
                fontWeight: 600,
                fontFamily: 'var(--font-ui)',
                letterSpacing: '0.08em',
                marginBottom: -1,
              }}
            >
              {info.flag} {info.label}
            </button>
          );
        })}
      </div>

      {/* Asset type filter */}
      <div style={{
        display: 'flex',
        gap: 4,
        padding: '6px 8px',
        overflowX: 'auto',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        {types.map(t => (
          <button
            key={t}
            onClick={() => setActiveType(t)}
            style={{
              padding: '3px 8px',
              borderRadius: 2,
              background: activeType === t ? 'var(--green-bg)' : 'transparent',
              color: activeType === t ? 'var(--green)' : 'var(--text-muted)',
              border: `1px solid ${activeType === t ? 'var(--green-dim)' : 'transparent'}`,
              fontSize: 10,
              fontWeight: 600,
              fontFamily: 'var(--font-ui)',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
              textTransform: 'uppercase',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Market grid */}
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {filtered.map(m => {
          const status = isSessionOpen(m.session_open, m.session_close);
          const isSelected = selected?.id === m.id;
          const statusColor = status === 'OPEN' ? 'var(--green)' : status === 'PRE-MARKET' ? 'var(--amber)' : 'var(--text-dim)';

          return (
            <div
              key={m.id}
              onClick={() => !disabled && onSelect(m)}
              style={{
                padding: '8px 10px',
                borderBottom: '1px solid var(--border)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                background: isSelected ? 'rgba(0, 217, 126, 0.06)' : 'transparent',
                borderLeft: isSelected ? '3px solid var(--green)' : '3px solid transparent',
                transition: 'all 0.1s',
                opacity: disabled ? 0.6 : 1,
              }}
              onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'var(--bg-surface-3)'; }}
              onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 700,
                    color: isSelected ? 'var(--green)' : 'var(--text-primary)',
                  }}>{m.id}</span>
                  <span className="badge" style={{
                    fontSize: 9,
                    padding: '1px 5px',
                    background: `${ASSET_COLORS[m.asset_type]}18`,
                    color: ASSET_COLORS[m.asset_type],
                    border: `1px solid ${ASSET_COLORS[m.asset_type]}30`,
                  }}>{m.asset_type}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
                    {m.currency_sym}{fmtPrice(m)}
                  </span>
                  <span style={{ fontSize: 9, color: statusColor, fontWeight: 600, letterSpacing: '0.05em' }}>
                    {status}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {m.name}
                </span>
                <div style={{ display: 'flex', gap: 8, fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                  <span>{m.exchange}</span>
                  <span>σ={m.default_sigma}</span>
                  <span>{m.session_open}–{m.session_close}</span>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 11 }}>
            No instruments match filter
          </div>
        )}
      </div>
    </div>
  );
}
