import { useState, useEffect } from 'react';
import type { MarketSpec, SimParams } from '../types';

interface Props {
  params: SimParams;
  onChange: (gamma?: number, kappa?: number, sigma?: number) => void;
  market: MarketSpec | null;
  currentSigma: number;
  currentS: number;
  currentQ: number;
  currentT: number;
  disabled?: boolean;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  color,
  fmt,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color: string;
  fmt: (v: number) => string;
  disabled?: boolean;
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-ui)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {label}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color }}>
          {fmt(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ opacity: disabled ? 0.5 : 1 }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
        <span>{fmt(min)}</span>
        <span>{fmt(max)}</span>
      </div>
    </div>
  );
}

export function ParameterPanel({
  params,
  onChange,
  market,
  currentSigma,
  currentS,
  currentQ,
  currentT,
  disabled,
}: Props) {
  const [gamma, setGamma] = useState(params.gamma);
  const [kappa, setKappa] = useState(params.kappa);
  const [sigma, setSigma] = useState(currentSigma || (market?.default_sigma ?? 0.2));

  // Sync sigma from outside (news shock can change it)
  useEffect(() => {
    if (currentSigma > 0) setSigma(currentSigma);
  }, [currentSigma]);

  useEffect(() => {
    if (market) setSigma(market.default_sigma);
  }, [market]);

  const handleReset = () => {
    if (!market) return;
    setGamma(0.1);
    setKappa(1.5);
    setSigma(market.default_sigma);
    onChange(0.1, 1.5, market.default_sigma);
  };

  // Live formula preview
  const tau = Math.max(params.T - currentT, 0.001);
  const r = currentS - currentQ * gamma * sigma ** 2 * tau;
  const halfSpread = 0.5 * gamma * sigma ** 2 * tau + (1 / gamma) * Math.log(1 + gamma / kappa);
  const sym = market?.currency_sym ?? '$';
  const dec = market?.price_decimals ?? 2;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <span>Model Parameters</span>
        <button
          className="btn btn-ghost"
          onClick={handleReset}
          disabled={disabled || !market}
          style={{ padding: '2px 8px', fontSize: 10 }}
        >
          Reset Defaults
        </button>
      </div>

      <div style={{ padding: '12px 14px' }}>
        <SliderRow
          label="γ — Risk Aversion"
          value={gamma}
          min={0.01}
          max={0.5}
          step={0.01}
          color="var(--amber)"
          fmt={v => v.toFixed(3)}
          disabled={disabled}
          onChange={v => { setGamma(v); onChange(v, undefined, undefined); }}
        />
        <SliderRow
          label="κ — Arrival Rate"
          value={kappa}
          min={0.1}
          max={5.0}
          step={0.1}
          color="var(--cyan)"
          fmt={v => v.toFixed(1)}
          disabled={disabled}
          onChange={v => { setKappa(v); onChange(undefined, v, undefined); }}
        />
        <SliderRow
          label="σ — Volatility (ann.)"
          value={sigma}
          min={0.01}
          max={1.5}
          step={0.01}
          color="var(--purple)"
          fmt={v => v.toFixed(3)}
          disabled={disabled}
          onChange={v => { setSigma(v); onChange(undefined, undefined, v); }}
        />

        {/* Formula preview */}
        <div style={{
          marginTop: 12,
          padding: '10px 12px',
          background: 'var(--bg-surface-3)',
          borderRadius: 3,
          border: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
            A-S Formula Preview
          </div>

          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, lineHeight: 1.8 }}>
            <div style={{ color: 'var(--text-muted)' }}>
              r = s − q·γ·σ²·τ
            </div>
            <div style={{ color: 'var(--text-secondary)', paddingLeft: 12 }}>
              = {sym}{currentS.toFixed(dec)} − {currentQ}·{gamma.toFixed(3)}·{sigma.toFixed(3)}²·{tau.toFixed(3)}
            </div>
            <div style={{ color: 'var(--blue)', fontWeight: 600 }}>
              = {sym}{r.toFixed(dec + 1)}
            </div>

            <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
              δ* = ½γσ²τ + (1/γ)·ln(1+γ/κ)
            </div>
            <div style={{ color: 'var(--amber)', fontWeight: 600 }}>
              = {sym}{halfSpread.toFixed(dec + 2)} (half-spread)
            </div>

            <div style={{ marginTop: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              <div style={{ color: 'var(--green)' }}>
                Bid = {sym}{(r - halfSpread).toFixed(dec + 1)}
              </div>
              <div style={{ color: 'var(--red)' }}>
                Ask = {sym}{(r + halfSpread).toFixed(dec + 1)}
              </div>
            </div>
          </div>
        </div>

        {/* Speed control */}
        <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>
          <div style={{ marginBottom: 4 }}>Simulation horizon: T = {params.T} | dt = {params.dt}</div>
          <div style={{ fontSize: 9, color: 'var(--text-dim)' }}>
            {Math.round(1 / params.dt)} ticks/unit · {(params.dt * 100).toFixed(1)}% of horizon per tick
          </div>
        </div>
      </div>
    </div>
  );
}
