"""
P&L tracking engine: realised, unrealised, total, Sharpe ratio, max drawdown.

P&L definitions:
  Realised P&L   = Σ (ask_fill − s) + Σ (s − bid_fill)
  Unrealised P&L = q × S_current
  Total P&L      = Realised + Unrealised

Sharpe (annualised):
  μ_returns / σ_returns × √(252 / dt)   [using dt as proxy for tick frequency]
"""
import numpy as np
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class PnLSnapshot:
    """Point-in-time P&L state."""
    realised: float
    unrealised: float
    total: float
    sharpe: float | None
    max_dd: float
    trade_count: int
    win_rate: float | None   # fraction of trades with positive pnl_delta

    def as_dict(self) -> dict:
        return {
            "realised": round(self.realised, 4),
            "unrealised": round(self.unrealised, 4),
            "total": round(self.total, 4),
            "sharpe": round(self.sharpe, 4) if self.sharpe is not None else None,
            "max_dd": round(self.max_dd, 4),
            "trade_count": self.trade_count,
            "win_rate": round(self.win_rate, 4) if self.win_rate is not None else None,
        }


class PnLEngine:
    """
    Tracks and computes all P&L metrics for the market making simulation.

    Sharpe warmup: requires at least 30 ticks of return history.
    Max drawdown: monotonically non-decreasing (running high-water mark).
    """

    def __init__(self, dt: float = 0.005):
        self.dt = dt
        self.realised: float = 0.0
        self.inventory: int = 0
        self.pnl_history: list[float] = []
        self.return_series: list[float] = []
        self._peak: float = 0.0
        self.max_drawdown: float = 0.0
        self.trade_count: int = 0
        self._winning_trades: int = 0

    def apply_trades(self, trades, s: float) -> None:
        """
        Apply a list of Trade objects to update realised P&L and inventory.

        Parameters
        ----------
        trades : list[Trade]  — from OrderBook.try_fill()
        s      : float        — current mid-price (for unrealised calc)
        """
        for trade in trades:
            self.realised += trade.pnl_delta
            self.inventory += trade.inventory_delta
            self.trade_count += 1
            if trade.pnl_delta > 0:
                self._winning_trades += 1

    def snapshot(self, s: float) -> PnLSnapshot:
        """
        Compute a P&L snapshot at current mid-price s.
        Updates running statistics (history, drawdown, Sharpe).

        Parameters
        ----------
        s : float — current GBM mid-price
        """
        unrealised = float(self.inventory) * s
        total = self.realised + unrealised

        # Append to history
        self.pnl_history.append(total)
        if len(self.pnl_history) > 1:
            ret = self.pnl_history[-1] - self.pnl_history[-2]
            self.return_series.append(ret)

        # High-water mark and drawdown
        if total > self._peak:
            self._peak = total
        drawdown = self._peak - total
        if drawdown > self.max_drawdown:
            self.max_drawdown = drawdown

        # Win rate
        win_rate = (
            self._winning_trades / self.trade_count
            if self.trade_count > 0
            else None
        )

        return PnLSnapshot(
            realised=self.realised,
            unrealised=unrealised,
            total=total,
            sharpe=self._sharpe(),
            max_dd=self.max_drawdown,
            trade_count=self.trade_count,
            win_rate=win_rate,
        )

    def _sharpe(self) -> float | None:
        """
        Annualised Sharpe ratio.
        Requires ≥ 30 return observations for meaningful estimate.
        Annualisation factor: √(252 / dt) assuming dt = fraction of trading day.
        """
        if len(self.return_series) < 30:
            return None

        r = np.array(self.return_series, dtype=float)
        mu = float(np.mean(r))
        sd = float(np.std(r, ddof=1))

        if sd < 1e-12:
            return None

        # dt represents fraction of trading day; 252 trading days/year
        ann_factor = np.sqrt(252.0 / self.dt)
        return float((mu / sd) * ann_factor)

    def reset(self) -> None:
        """Full reset to initial state."""
        self.__init__(self.dt)

    @property
    def avg_pnl_per_trade(self) -> float | None:
        if self.trade_count == 0:
            return None
        return self.realised / self.trade_count
