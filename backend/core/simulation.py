"""
Simulation state management and tick execution.
Combines GBM, Avellaneda-Stoikov, OrderBook, and PnL engines.
"""
from dataclasses import dataclass, field
from typing import Any

from .gbm import GBMEngine
from .avellaneda import AvellanedaStoikov, Quotes
from .orderbook import OrderBook, Trade
from .pnl import PnLEngine, PnLSnapshot
from ..markets.registry import MARKET_REGISTRY
from ..markets.india import MarketSpec


@dataclass
class SimulationState:
    """
    Full simulation state. One instance per active session.
    Thread-safety: single-threaded (uvicorn default).
    """
    market_id: str
    gamma: float = 0.10
    kappa: float = 1.50
    T: float = 1.00
    dt: float = 0.005

    # Populated in __post_init__
    market: MarketSpec = field(init=False)
    gbm: GBMEngine = field(init=False)
    model: AvellanedaStoikov = field(init=False)
    book: OrderBook = field(init=False)
    pnl: PnLEngine = field(init=False)
    done: bool = field(init=False, default=False)
    paused: bool = field(init=False, default=False)
    tick_count: int = field(init=False, default=0)
    news_events: list[dict] = field(init=False, default_factory=list)

    def __post_init__(self) -> None:
        spec = MARKET_REGISTRY.get(self.market_id)
        if spec is None:
            available = list(MARKET_REGISTRY.keys())[:5]
            raise ValueError(
                f"Unknown market '{self.market_id}'. "
                f"Available: {available}..."
            )
        self.market = spec

        self.gbm = GBMEngine(
            s0=spec.default_price,
            sigma=spec.default_sigma,
            dt=self.dt,
        )
        self.model = AvellanedaStoikov(
            gamma=self.gamma,
            kappa=self.kappa,
            T=self.T,
        )
        self.book = OrderBook(
            kappa=self.kappa,
            dt=self.dt,
            inv_limit=10,
            tick_size=spec.tick_size,
        )
        self.pnl = PnLEngine(dt=self.dt)

    def apply_news_shock(
        self,
        price_pct: float,
        vol_mult: float,
        headline: str = "",
        news_data: dict | None = None,
    ) -> dict:
        """Apply a news-driven shock to price and volatility."""
        old_s = self.gbm.s
        old_sigma = self.gbm.sigma

        new_s = self.gbm.apply_price_shock(price_pct)
        new_sigma = self.gbm.apply_vol_shock(vol_mult)

        event = {
            "t": self.gbm.t,
            "tick": self.tick_count,
            "headline": headline,
            "price_before": old_s,
            "price_after": new_s,
            "sigma_before": old_sigma,
            "sigma_after": new_sigma,
            "price_pct": price_pct,
            "vol_mult": vol_mult,
            **(news_data or {}),
        }
        self.news_events.append(event)
        return event

    def update_params(
        self,
        gamma: float | None = None,
        kappa: float | None = None,
        sigma: float | None = None,
    ) -> None:
        """Live parameter update (called from ParameterPanel sliders)."""
        self.model.update_params(gamma=gamma, kappa=kappa)
        if sigma is not None:
            self.gbm.apply_vol_shock(1.0, base_sigma=sigma)
            self.gbm.base_sigma = sigma
        if kappa is not None:
            self.book.update_kappa(kappa)


def run_tick(state: SimulationState) -> dict[str, Any]:
    """
    Execute one simulation tick and return full state as JSON-serialisable dict.

    Steps:
    1. Advance GBM price
    2. Compute A-S optimal quotes
    3. Attempt Poisson fills (orderbook)
    4. Update P&L
    5. Check horizon boundary
    6. Return complete tick response
    """
    if state.done:
        return {"error": "simulation complete", "t": state.gbm.t}

    # ── 1. Advance GBM ───────────────────────────────────────────────────────
    s = state.gbm.step()
    t = state.gbm.t

    # ── 2. Compute A-S quotes ────────────────────────────────────────────────
    q = state.pnl.inventory
    quotes: Quotes = state.model.quotes(
        s=s,
        q=q,
        t=t,
        sigma=state.gbm.sigma,
    )

    # ── 3. Poisson fills ─────────────────────────────────────────────────────
    trades: list[Trade] = state.book.try_fill(
        q=q,
        bid=quotes.bid,
        ask=quotes.ask,
        s=s,
        t=t,
    )

    # ── 4. P&L update ────────────────────────────────────────────────────────
    state.pnl.apply_trades(trades, s)
    snap: PnLSnapshot = state.pnl.snapshot(s)

    # ── 5. Horizon check ────────────────────────────────────────────────────
    state.tick_count += 1
    if t >= state.T:
        state.done = True

    # ── 6. Compute derived metrics ───────────────────────────────────────────
    spread_bps = (quotes.spread / s) * 10_000 if s > 0 else 0.0
    fill_rate = (state.book.total_fills / max(state.tick_count * 2, 1)) * 100

    # Synthetic L2 orderbook for display
    ob = state.book.synthetic_levels(
        bid=quotes.bid,
        ask=quotes.ask,
        levels=5,
    )

    return {
        # Time
        "t": round(t, 6),
        "tick": state.tick_count,
        "done": state.done,
        # Prices
        "s": round(s, state.market.price_decimals + 2),
        "bid": round(quotes.bid, state.market.price_decimals + 2),
        "ask": round(quotes.ask, state.market.price_decimals + 2),
        "reservation": round(quotes.reservation, state.market.price_decimals + 2),
        "spread": round(quotes.spread, state.market.price_decimals + 2),
        "spread_bps": round(spread_bps, 2),
        # Position
        "inventory": state.pnl.inventory,
        # P&L
        "realised_pnl": round(snap.realised, 4),
        "unrealised_pnl": round(snap.unrealised, 4),
        "total_pnl": round(snap.total, 4),
        "sharpe": snap.sharpe,
        "max_dd": round(snap.max_dd, 4),
        # Execution
        "trades": [tr.as_dict() for tr in trades],
        "trade_count": snap.trade_count,
        "fill_rate": round(fill_rate, 2),
        "win_rate": snap.win_rate,
        # Model state
        "sigma": round(state.gbm.sigma, 6),
        "gamma": state.model.gamma,
        "kappa": state.model.kappa,
        # Orderbook
        "orderbook": ob,
        # Market info
        "currency_sym": state.market.currency_sym,
        "price_decimals": state.market.price_decimals,
    }
