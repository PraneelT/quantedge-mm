import { useState, useRef } from 'react';
import type { NewsShock, MarketSpec } from '../types';
import { useNewsShock } from '../hooks/useNewsShock';

interface Props {
  market: MarketSpec | null;
  running: boolean;
  onShock: (evt: { t: number; headline: string; sentiment: string; price_pct: number; vol_mult: number }) => void;
}

const INDIA_PRESETS = [
  'RBI cuts repo rate by 25 basis points — growth concerns dominate',
  'FII massive outflows from NSE — emerging market risk-off',
  'SEBI tightens F&O margin requirements immediately',
  'India Q2 GDP misses expectations — slowdown fears',
  'Adani Group announces mega FPO — dilution concerns',
  'INR hits all-time low vs USD — RBI intervenes',
  'India inflation surges above 7% — rate hike fears',
  'NSE circuit breaker triggered — market halted',
  'GST revenue record high — fiscal consolidation positive',
  'RBI raises CRR — banking liquidity crunch',
];

const GLOBAL_PRESETS = [
  'Federal Reserve raises rates 50bps — hawkish surprise',
  'NVDA earnings massive beat — AI demand surges',
  'US banking crisis — regional banks under pressure',
  'Oil supply shock — OPEC+ unexpected production cut',
  'Bank of England emergency rate cut — recession risk',
  'China economic stimulus package announced',
  'Bitcoin ETF approval — crypto market rallies',
  'US CPI inflation higher than expected — stagflation',
  'ECB emergency bond purchase program activated',
  'Tech sector layoffs accelerate — growth slowdown',
];

const SENTIMENT_CONFIG = {
  bull: { emoji: '📈', color: 'var(--green)', label: 'BULLISH' },
  bear: { emoji: '📉', color: 'var(--red)', label: 'BEARISH' },
  neutral: { emoji: '➡️', color: 'var(--amber)', label: 'NEUTRAL' },
};

const DURATION_COLORS = {
  intraday: 'var(--blue)',
  'multi-day': 'var(--amber)',
  structural: 'var(--red)',
};

export function NewsEngine({ market, running, onShock }: Props) {
  const [headline, setHeadline] = useState('');
  const [activeTab, setActiveTab] = useState<'india' | 'global'>('india');
  const [useMock, setUseMock] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { loading, error, lastShock, history, analyze } = useNewsShock(
    market?.id ?? '',
    onShock,
  );

  const handleAnalyze = async () => {
    if (!headline.trim() || loading) return;
    await analyze(headline.trim(), running, useMock);
  };

  const handlePreset = (text: string) => {
    setHeadline(text);
    inputRef.current?.focus();
  };

  const shock = lastShock;
  const sentCfg = shock ? SENTIMENT_CONFIG[shock.sentiment] : null;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="panel-header">
        <span>News Shock Engine</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={useMock}
              onChange={e => setUseMock(e.target.checked)}
              style={{ width: 12, height: 12 }}
            />
            Mock (offline)
          </label>
          <span style={{ color: loading ? 'var(--amber)' : 'var(--text-dim)', fontSize: 10 }}>
            {loading ? '⟳ Analyzing…' : '⚡ CLAUDE + WEB'}
          </span>
        </div>
      </div>

      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {/* Headline input */}
        <textarea
          ref={inputRef}
          value={headline}
          onChange={e => setHeadline(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAnalyze(); } }}
          placeholder="Enter news headline… (Enter to analyze)"
          style={{ minHeight: 56, fontSize: 12 }}
        />

        <button
          className="btn btn-primary"
          onClick={handleAnalyze}
          disabled={loading || !headline.trim()}
          style={{ opacity: loading || !headline.trim() ? 0.5 : 1, width: '100%', justifyContent: 'center' }}
        >
          {loading ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
              Analyzing with Claude + Web Search…
            </span>
          ) : (
            '⚡ Analyze & Apply Shock'
          )}
        </button>

        {error && (
          <div style={{
            padding: '6px 10px',
            background: 'var(--red-bg)',
            border: '1px solid rgba(255,71,87,0.3)',
            borderRadius: 3,
            fontSize: 11,
            color: 'var(--red)',
            fontFamily: 'var(--font-mono)',
          }}>
            ✗ {error}
          </div>
        )}
      </div>

      {/* Presets */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
          {(['india', 'global'] as const).map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                padding: '3px 10px',
                borderRadius: 2,
                background: activeTab === t ? 'var(--blue-bg)' : 'transparent',
                color: activeTab === t ? 'var(--blue)' : 'var(--text-muted)',
                border: `1px solid ${activeTab === t ? 'var(--blue-dim)' : 'transparent'}`,
                fontSize: 10,
                fontWeight: 600,
                fontFamily: 'var(--font-ui)',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {t === 'india' ? '🇮🇳 India' : '🌐 Global'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {(activeTab === 'india' ? INDIA_PRESETS : GLOBAL_PRESETS).map((p, i) => (
            <button
              key={i}
              onClick={() => handlePreset(p)}
              style={{
                padding: '3px 8px',
                borderRadius: 2,
                background: 'var(--bg-surface-3)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                fontSize: 10,
                fontFamily: 'var(--font-ui)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.1s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--blue)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            >
              {p.length > 42 ? p.slice(0, 42) + '…' : p}
            </button>
          ))}
        </div>
      </div>

      {/* Last shock result */}
      {shock && sentCfg && (
        <div style={{
          margin: '10px 12px',
          padding: '10px 12px',
          background: `${sentCfg.color}0D`,
          border: `1px solid ${sentCfg.color}30`,
          borderRadius: 4,
          animation: 'fadeIn 0.3s ease',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18 }}>{sentCfg.emoji}</span>
              <span style={{ fontWeight: 700, color: sentCfg.color, fontSize: 12, letterSpacing: '0.08em' }}>
                {sentCfg.label}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <span className="badge" style={{
                background: (shock.price_shock_pct ?? 0) >= 0 ? 'var(--green-bg)' : 'var(--red-bg)',
                color: (shock.price_shock_pct ?? 0) >= 0 ? 'var(--green)' : 'var(--red)',
                border: `1px solid ${(shock.price_shock_pct ?? 0) >= 0 ? 'var(--green-dim)' : 'var(--red-dim)'}30`,
              }}>
                {(shock.price_shock_pct ?? 0) >= 0 ? '+' : ''}{(shock.price_shock_pct ?? 0).toFixed(1)}% PRICE
              </span>
              <span className="badge badge-amber">
                {(shock.vol_multiplier ?? 1).toFixed(1)}× VOL
              </span>
              <span className="badge" style={{
                background: 'transparent',
                color: DURATION_COLORS[shock.duration] ?? 'var(--text-muted)',
                border: `1px solid ${DURATION_COLORS[shock.duration] ?? 'var(--border)'}40`,
              }}>
                {shock.duration?.toUpperCase()}
              </span>
            </div>
          </div>

          <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6, lineHeight: 1.5 }}>
            {shock.reasoning}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div style={{ fontSize: 10, padding: '4px 8px', background: 'rgba(0,217,126,0.06)', borderRadius: 3, borderLeft: '2px solid var(--green)' }}>
              <div style={{ color: 'var(--green)', fontSize: 9, fontWeight: 600, marginBottom: 2 }}>🇮🇳 INDIA</div>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.4 }}>{shock.india_impact}</div>
            </div>
            <div style={{ fontSize: 10, padding: '4px 8px', background: 'rgba(33,150,243,0.06)', borderRadius: 3, borderLeft: '2px solid var(--blue)' }}>
              <div style={{ color: 'var(--blue)', fontSize: 9, fontWeight: 600, marginBottom: 2 }}>🌐 GLOBAL</div>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.4 }}>{shock.global_impact}</div>
            </div>
          </div>

          {(shock.affected_sectors ?? []).length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
              {(shock.affected_sectors ?? []).map((s, i) => (
                <span key={i} className="badge badge-grey" style={{ fontSize: 9 }}>
                  {s}
                </span>
              ))}
            </div>
          )}

          <div style={{ marginTop: 6, fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
            Confidence: {((shock.confidence ?? 0) * 100).toFixed(0)}% · Applied at t={shock.applied_at?.toFixed(3)}
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 1 && (
        <div style={{ padding: '0 12px 10px', overflowY: 'auto', flex: 1 }}>
          <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
            Shock History
          </div>
          {history.slice(1).map((h, i) => {
            const cfg = SENTIMENT_CONFIG[h.sentiment];
            return (
              <div key={i} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '4px 0',
                borderBottom: '1px solid var(--border)',
                fontSize: 10,
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
              }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                  {cfg.emoji} {h.headline}
                </span>
                <span style={{ color: cfg.color, flexShrink: 0 }}>
                  {(h.price_shock_pct ?? 0) >= 0 ? '+' : ''}{(h.price_shock_pct ?? 0).toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
