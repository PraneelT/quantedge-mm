export interface MarketSpec {
  id: string;
  name: string;
  exchange: string;
  country: 'IN' | 'US' | 'EU' | 'GLOBAL';
  currency: string;
  currency_sym: string;
  asset_type: 'equity' | 'futures' | 'commodity' | 'currency' | 'crypto' | 'forex';
  default_price: number;
  default_sigma: number;
  tick_size: number;
  lot_size: number;
  price_decimals: number;
  session_open: string;
  session_close: string;
  description: string;
}

export interface OrderBookLevel {
  price: number;
  size: number;
}

export interface OrderBook {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
}

export interface Trade {
  side: 'BUY' | 'SELL';
  price: number;
  pnl_delta: number;
  inventory_delta: number;
  t: number;
}

export interface TickData {
  t: number;
  tick: number;
  done: boolean;
  s: number;
  bid: number;
  ask: number;
  reservation: number;
  spread: number;
  spread_bps: number;
  inventory: number;
  realised_pnl: number;
  unrealised_pnl: number;
  total_pnl: number;
  sharpe: number | null;
  max_dd: number;
  trades: Trade[];
  trade_count: number;
  fill_rate: number;
  win_rate: number | null;
  sigma: number;
  gamma: number;
  kappa: number;
  orderbook: OrderBook;
  currency_sym: string;
  price_decimals: number;
}

export interface NewsShock {
  sentiment: 'bull' | 'bear' | 'neutral';
  price_shock_pct: number;
  vol_multiplier: number;
  confidence: number;
  asset_class: string;
  india_impact: string;
  global_impact: string;
  reasoning: string;
  affected_sectors: string[];
  duration: 'intraday' | 'multi-day' | 'structural';
  headline: string;
  applied_at: number;
}

export interface SimParams {
  gamma: number;
  kappa: number;
  T: number;
  dt: number;
}

export interface PricePoint {
  t: number;
  s: number;
  bid: number;
  ask: number;
  reservation: number;
}

export interface PnLPoint {
  t: number;
  realised: number;
  total: number;
}

export interface NewsEvent {
  t: number;
  headline: string;
  sentiment: string;
  price_pct: number;
  vol_mult: number;
}
