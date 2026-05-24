"""
Synthetic limit order book with Poisson-process fill simulation.

Fill model: each side has independent Poisson arrival process.
P(fill in Δt) = κ · Δt  (for each side independently)
Inventory hard limits enforced: |q| ≤ inv_limit
"""
import random
from dataclasses import dataclass, field
from typing import Literal


@dataclass
class Trade:
    """A single executed trade."""
    side: Literal["BUY", "SELL"]
    price: float
    pnl_delta: float       # realised edge on this trade
    inventory_delta: int   # +1 for buy, -1 for sell
    t: float               # simulation time of fill

    def as_dict(self) -> dict:
        return {
            "side": self.side,
            "price": self.price,
            "pnl_delta": self.pnl_delta,
            "inventory_delta": self.inventory_delta,
            "t": self.t,
        }


class OrderBook:
    """
    Synthetic L2 order book with Poisson fill simulation.

    Fills are modelled as independent arrival processes on each side:
      - Market sell (hits our bid) → we BUY  → inventory += 1
      - Market buy  (hits our ask) → we SELL → inventory -= 1

    Inventory limits are enforced: we won't take a fill that pushes |q| > inv_limit.
    """

    def __init__(
        self,
        kappa: float = 1.5,
        dt: float = 0.005,
        inv_limit: int = 10,
        tick_size: float = 0.05,
    ):
        self.kappa = kappa
        self.dt = dt
        self.inv_limit = inv_limit
        self.tick_size = tick_size
        self._fill_count = {"BUY": 0, "SELL": 0}

    def try_fill(
        self,
        q: int,
        bid: float,
        ask: float,
        s: float,
        t: float,
    ) -> list[Trade]:
        """
        Attempt Poisson fills on both sides of the book.

        Each side has independent Bernoulli trial with p = κ·Δt.
        Edge per fill = half-spread (positive when no adverse selection).

        Parameters
        ----------
        q   : Current inventory
        bid : Our optimal bid quote
        ask : Our optimal ask quote
        s   : Current mid-price (used to compute edge)
        t   : Current simulation time
        """
        trades: list[Trade] = []
        p = min(self.kappa * self.dt, 1.0)  # clamp probability

        # ── Bid side: market sell hits our bid → we BUY ──────────────────────
        if q < self.inv_limit and random.random() < p:
            price = round(bid, 10)
            # Edge: we buy at bid < s → edge = s − bid > 0 when bid < s
            pnl_delta = s - price
            trades.append(Trade(
                side="BUY",
                price=price,
                pnl_delta=pnl_delta,
                inventory_delta=+1,
                t=t,
            ))
            self._fill_count["BUY"] += 1

        # ── Ask side: market buy hits our ask → we SELL ───────────────────────
        if q > -self.inv_limit and random.random() < p:
            price = round(ask, 10)
            # Edge: we sell at ask > s → edge = ask − s > 0 when ask > s
            pnl_delta = price - s
            trades.append(Trade(
                side="SELL",
                price=price,
                pnl_delta=pnl_delta,
                inventory_delta=-1,
                t=t,
            ))
            self._fill_count["SELL"] += 1

        return trades

    def synthetic_levels(
        self,
        bid: float,
        ask: float,
        levels: int = 5,
    ) -> dict:
        """
        Generate synthetic L2 book for display purposes.
        Volumes are randomised but realistic-looking.
        """
        bids: list[dict] = []
        asks: list[dict] = []

        for i in range(levels):
            # Bids: price decreases away from top
            bids.append({
                "price": round(bid - i * self.tick_size, 8),
                "size": random.randint(50, 800) * (1 + i),
            })
            # Asks: price increases away from top
            asks.append({
                "price": round(ask + i * self.tick_size, 8),
                "size": random.randint(50, 800) * (1 + i),
            })

        return {"bids": bids, "asks": asks}

    @property
    def fill_counts(self) -> dict:
        return dict(self._fill_count)

    @property
    def total_fills(self) -> int:
        return sum(self._fill_count.values())

    def reset(self) -> None:
        self._fill_count = {"BUY": 0, "SELL": 0}

    def update_kappa(self, kappa: float) -> None:
        """Update arrival rate (called when user adjusts slider)."""
        self.kappa = max(0.01, min(20.0, float(kappa)))
