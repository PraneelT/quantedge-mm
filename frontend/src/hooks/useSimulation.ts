import { useState, useRef, useCallback, useEffect } from 'react';
import type { TickData, MarketSpec, PricePoint, PnLPoint, Trade, NewsEvent, SimParams } from '../types';

const API = '';  // proxied via Vite to localhost:8000

const MAX_HISTORY = 500;

interface SimulationStore {
  running: boolean;
  paused: boolean;
  market: MarketSpec | null;
  tick: TickData | null;
  priceHistory: PricePoint[];
  pnlHistory: PnLPoint[];
  trades: Trade[];
  newsEvents: NewsEvent[];
  error: string | null;
  tickInterval: number;  // ms between ticks
}

export function useSimulation() {
  const [state, setState] = useState<SimulationStore>({
    running: false,
    paused: false,
    market: null,
    tick: null,
    priceHistory: [],
    pnlHistory: [],
    trades: [],
    newsEvents: [],
    error: null,
    tickInterval: 200,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickIntervalRef = useRef(200);

  const clearLoop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const fetchTick = useCallback(async () => {
    try {
      const res = await fetch(`${API}/sim/tick`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'tick failed' }));
        setState(s => ({ ...s, error: err.detail || 'Tick error', running: false }));
        clearLoop();
        return;
      }
      const data: TickData = await res.json();

      setState(prev => {
        const newTrades: Trade[] = [...data.trades, ...prev.trades].slice(0, 200);
        const newPriceHistory: PricePoint[] = [
          ...prev.priceHistory,
          { t: data.t, s: data.s, bid: data.bid, ask: data.ask, reservation: data.reservation },
        ].slice(-MAX_HISTORY);
        const newPnlHistory: PnLPoint[] = [
          ...prev.pnlHistory,
          { t: data.t, realised: data.realised_pnl, total: data.total_pnl },
        ].slice(-MAX_HISTORY);

        return {
          ...prev,
          tick: data,
          priceHistory: newPriceHistory,
          pnlHistory: newPnlHistory,
          trades: newTrades,
          error: null,
          running: !data.done,
        };
      });

      if (data.done) {
        clearLoop();
        setState(s => ({ ...s, running: false }));
      }
    } catch (e) {
      setState(s => ({ ...s, error: `Network error: ${e}` }));
    }
  }, [clearLoop]);

  const startSim = useCallback(async (
    marketId: string,
    params: SimParams,
  ) => {
    clearLoop();

    // Fetch market spec
    const mRes = await fetch(`${API}/markets/${marketId}`);
    const market: MarketSpec = await mRes.json();

    const res = await fetch(`${API}/sim/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        market_id: marketId,
        gamma: params.gamma,
        kappa: params.kappa,
        T: params.T,
        dt: params.dt,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setState(s => ({ ...s, error: err.detail || 'Start failed' }));
      return;
    }

    setState({
      running: true,
      paused: false,
      market,
      tick: null,
      priceHistory: [],
      pnlHistory: [],
      trades: [],
      newsEvents: [],
      error: null,
      tickInterval: tickIntervalRef.current,
    });

    // Start tick loop
    intervalRef.current = setInterval(fetchTick, tickIntervalRef.current);
  }, [clearLoop, fetchTick]);

  const pauseResume = useCallback(() => {
    setState(prev => {
      if (prev.paused) {
        // Resume
        intervalRef.current = setInterval(fetchTick, tickIntervalRef.current);
        return { ...prev, paused: false };
      } else {
        // Pause
        clearLoop();
        return { ...prev, paused: true };
      }
    });
  }, [clearLoop, fetchTick]);

  const reset = useCallback(async () => {
    clearLoop();
    await fetch(`${API}/sim/reset`, { method: 'POST' });
    setState(prev => ({
      ...prev,
      running: false,
      paused: false,
      tick: null,
      priceHistory: [],
      pnlHistory: [],
      trades: [],
      newsEvents: [],
      error: null,
    }));
  }, [clearLoop]);

  const updateParams = useCallback(async (
    gamma?: number,
    kappa?: number,
    sigma?: number,
  ) => {
    await fetch(`${API}/sim/params`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gamma, kappa, sigma }),
    });
  }, []);

  const addNewsEvent = useCallback((evt: NewsEvent) => {
    setState(prev => ({
      ...prev,
      newsEvents: [evt, ...prev.newsEvents].slice(0, 50),
    }));
  }, []);

  const setTickInterval = useCallback((ms: number) => {
    tickIntervalRef.current = ms;
    setState(s => ({ ...s, tickInterval: ms }));
    if (intervalRef.current) {
      clearLoop();
      intervalRef.current = setInterval(fetchTick, ms);
    }
  }, [clearLoop, fetchTick]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') { e.preventDefault(); pauseResume(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pauseResume]);

  // Cleanup on unmount
  useEffect(() => () => clearLoop(), [clearLoop]);

  return {
    ...state,
    startSim,
    pauseResume,
    reset,
    updateParams,
    addNewsEvent,
    setTickInterval,
  };
}
