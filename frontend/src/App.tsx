import { useState } from 'react';
import './styles/globals.css';

import { MarketSelector } from './components/MarketSelector';
import { OrderBook } from './components/OrderBook';
import { PnLChart } from './components/PnLChart';
import { PriceChart } from './components/PriceChart';
import { MetricsBar } from './components/MetricsBar';
import { InventoryGauge } from './components/InventoryGauge';
import { NewsEngine } from './components/NewsEngine';
import { TradeLog } from './components/TradeLog';
import { ParameterPanel } from './components/ParameterPanel';
import { SessionClock } from './components/SessionClock';

import { useSimulation } from './hooks/useSimulation';
import type { MarketSpec, SimParams } from './types';

const DEFAULT_PARAMS: SimParams = {
  gamma: 0.10,
  kappa: 1.50,
  T: 1.00,
  dt: 0.005,
};

export default function App() {
  const [selectedMarket, setSelectedMarket] = useState<MarketSpec | null>(null);
  const [params, setParams] = useState<SimParams>(DEFAULT_PARAMS);
  const [leftTab, setLeftTab] = useState<'selector' | 'orderbook' | 'params'>('selector');

  const sim = useSimulation();

  const handleStart = async () => {
    if (!selectedMarket) return;
    await sim.startSim(selectedMarket.id, params);
  };

  const handleParamChange = (gamma?: number, kappa?: number, sigma?: number) => {
    if (gamma !== undefined) setParams(p => ({ ...p, gamma }));
    if (kappa !== undefined) setParams(p => ({ ...p, kappa }));
    sim.updateParams(gamma, kappa, sigma);
  };

  const market = sim.market ?? selectedMarket;
  const tick = sim.tick;
  const currentSigma = tick?.sigma ?? (selectedMarket?.default_sigma ?? 0.20);

  const canStart = !!selectedMarket && !sim.running;
  const isRunning = sim.running && !sim.paused;

  return (
    <div className="app-layout">

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <header className="app-header">
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{
            width: 28,
            height: 28,
            background: 'var(--green)',
            borderRadius: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 900,
            color: '#000',
            fontFamily: 'var(--font-mono)',
            flexShrink: 0,
          }}>Q</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', fontFamily: 'var(--font-ui)' }}>
              QuantEdge MM
            </div>
            <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Avellaneda-Stoikov Market Making Simulator
            </div>
          </div>
        </div>

        {/* Market badge */}
        {market && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 12px',
            background: 'var(--bg-surface-3)',
            border: '1px solid var(--border)',
            borderRadius: 3,
            flexShrink: 0,
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)', fontSize: 13 }}>
              {market.id}
            </span>
            <span style={{ color: 'var(--text-dim)', fontSize: 10 }}>{market.exchange}</span>
            {tick && (
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--blue)', fontSize: 13, fontWeight: 600 }}>
                {market.currency_sym}{tick.s.toFixed(market.price_decimals + 1)}
              </span>
            )}
          </div>
        )}

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
          {!sim.running ? (
            <button
              className="btn btn-primary"
              onClick={handleStart}
              disabled={!canStart}
              style={{ opacity: !canStart ? 0.5 : 1 }}
            >
              ▶ Start
            </button>
          ) : (
            <button
              className="btn"
              onClick={sim.pauseResume}
              style={{
                background: sim.paused ? 'var(--amber)' : 'var(--bg-surface-3)',
                color: sim.paused ? '#000' : 'var(--amber)',
                border: `1px solid ${sim.paused ? 'var(--amber)' : 'var(--amber)'}`,
              }}
            >
              {sim.paused ? '▶ Resume' : '⏸ Pause'}
            </button>
          )}

          <button
            className="btn btn-ghost"
            onClick={sim.reset}
            disabled={!sim.running && !tick}
          >
            ↺ Reset
          </button>

          {/* Speed selector */}
          <select
            value={sim.tickInterval}
            onChange={e => sim.setTickInterval(Number(e.target.value))}
            style={{
              background: 'var(--bg-surface-3)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
              padding: '5px 8px',
              borderRadius: 3,
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              cursor: 'pointer',
            }}
          >
            <option value={500}>0.5× Speed</option>
            <option value={200}>1× Speed</option>
            <option value={100}>2× Speed</option>
            <option value={50}>4× Speed</option>
            <option value={20}>10× Speed</option>
          </select>
        </div>

        {/* Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 4 }}>
          <div className={`dot ${sim.running && !sim.paused ? 'dot-green' : sim.paused ? 'dot-amber' : 'dot-grey'}`} />
          <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            {sim.running && !sim.paused ? 'LIVE' : sim.paused ? 'PAUSED' : 'IDLE'}
          </span>
        </div>

        {sim.error && (
          <div style={{
            padding: '3px 10px',
            background: 'var(--red-bg)',
            border: '1px solid rgba(255,71,87,0.3)',
            borderRadius: 3,
            fontSize: 10,
            color: 'var(--red)',
            fontFamily: 'var(--font-mono)',
          }}>
            ✗ {sim.error}
          </div>
        )}

        <div style={{ marginLeft: 'auto' }}>
          <SessionClock market={market} />
        </div>
      </header>

      {/* ── METRICS BAR ────────────────────────────────────────────────── */}
      <div className="app-metrics">
        <MetricsBar tick={tick} market={market} />
      </div>

      {/* ── LEFT PANEL ─────────────────────────────────────────────────── */}
      <div className="app-left">
        {/* Left panel tabs */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          {([
            ['selector', 'Markets'],
            ['orderbook', 'Order Book'],
            ['params', 'Parameters'],
          ] as const).map(([tab, label]) => (
            <button
              key={tab}
              onClick={() => setLeftTab(tab)}
              style={{
                flex: 1,
                padding: '8px 4px',
                background: leftTab === tab ? 'var(--bg-surface-3)' : 'transparent',
                color: leftTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                borderBottom: leftTab === tab ? '2px solid var(--green)' : '2px solid transparent',
                fontSize: 10,
                fontWeight: 600,
                fontFamily: 'var(--font-ui)',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: -1,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--bg-surface)' }}>
          {leftTab === 'selector' && (
            <MarketSelector
              onSelect={m => { setSelectedMarket(m); }}
              selected={selectedMarket}
              disabled={sim.running}
            />
          )}
          {leftTab === 'orderbook' && (
            <OrderBook
              orderbook={tick?.orderbook ?? null}
              bid={tick?.bid ?? 0}
              ask={tick?.ask ?? 0}
              spread={tick?.spread ?? 0}
              spreadBps={tick?.spread_bps ?? 0}
              market={market}
            />
          )}
          {leftTab === 'params' && (
            <ParameterPanel
              params={params}
              onChange={handleParamChange}
              market={market}
              currentSigma={currentSigma}
              currentS={tick?.s ?? market?.default_price ?? 0}
              currentQ={tick?.inventory ?? 0}
              currentT={tick?.t ?? 0}
              disabled={false}
            />
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────────────────── */}
      <div className="app-right">
        {/* P&L Chart */}
        <div style={{ flex: '0 0 220px', background: 'var(--bg-surface)' }}>
          <PnLChart
            data={sim.pnlHistory}
            newsEvents={sim.newsEvents}
            market={market}
          />
        </div>

        {/* Price Chart */}
        <div style={{ flex: '0 0 220px', background: 'var(--bg-surface)' }}>
          <PriceChart
            data={sim.priceHistory}
            newsEvents={sim.newsEvents}
            market={market}
          />
        </div>

        {/* News Engine */}
        <div style={{ flex: 1, minHeight: 320, background: 'var(--bg-surface)' }}>
          <NewsEngine
            market={market}
            running={sim.running}
            onShock={sim.addNewsEvent}
          />
        </div>
      </div>

      {/* ── BOTTOM BAR ─────────────────────────────────────────────────── */}
      <div className="app-bottom">
        <div style={{ background: 'var(--bg-surface)' }}>
          <InventoryGauge inventory={tick?.inventory ?? 0} limit={10} />
        </div>
        <div style={{ background: 'var(--bg-surface)' }}>
          <TradeLog trades={sim.trades} market={market} />
        </div>
      </div>

    </div>
  );
}
