import { useState, useCallback } from 'react';
import type { NewsShock } from '../types';

const API = '';

interface NewsShockState {
  loading: boolean;
  error: string | null;
  lastShock: NewsShock | null;
  history: NewsShock[];
}

export function useNewsShock(marketId: string, onShock?: (evt: { t: number; headline: string; sentiment: string; price_pct: number; vol_mult: number }) => void) {
  const [state, setState] = useState<NewsShockState>({
    loading: false,
    error: null,
    lastShock: null,
    history: [],
  });

  const analyze = useCallback(async (
    headline: string,
    applyToSim: boolean = true,
    useMock: boolean = false,
  ): Promise<NewsShock | null> => {
    if (!headline.trim()) return null;

    setState(s => ({ ...s, loading: true, error: null }));

    try {
      const res = await fetch(`${API}/news/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline,
          market_id: marketId,
          apply_to_sim: applyToSim,
          use_mock: useMock,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const analysis = data.analysis;
      const shockEvent = data.shock_event;

      const shock: NewsShock = {
        ...analysis,
        headline,
        applied_at: shockEvent?.t ?? 0,
      };

      setState(s => ({
        ...s,
        loading: false,
        lastShock: shock,
        history: [shock, ...s.history].slice(0, 20),
      }));

      if (data.shock_applied && shockEvent && onShock) {
        onShock({
          t: shockEvent.t,
          headline,
          sentiment: analysis.sentiment,
          price_pct: analysis.price_shock_pct,
          vol_mult: analysis.vol_multiplier,
        });
      }

      return shock;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setState(s => ({ ...s, loading: false, error: msg }));
      return null;
    }
  }, [marketId, onShock]);

  const clearHistory = useCallback(() => {
    setState(s => ({ ...s, history: [], lastShock: null }));
  }, []);

  return { ...state, analyze, clearHistory };
}
