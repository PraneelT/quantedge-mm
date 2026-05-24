"""
Avellaneda-Stoikov optimal market making model.
Reference: Avellaneda & Stoikov (2008), "High-frequency trading in a limit order book"
           Quantitative Finance, 8(3), 217-224.

Key equations:
  Reservation price:   r(s,q,t) = s − q·γ·σ²·(T−t)
  Optimal half-spread: δ*(t) = ½·γ·σ²·(T−t) + (1/γ)·ln(1 + γ/κ)
  Bid quote:           bid = r − δ*
  Ask quote:           ask = r + δ*
"""
import numpy as np
from dataclasses import dataclass


@dataclass
class Quotes:
    """Output of the A-S model: optimal bid/ask quotes."""
    reservation: float    # inventory-adjusted mid price
    spread: float         # total bid-ask spread
    bid: float            # optimal bid quote
    ask: float            # optimal ask quote
    half_spread: float    # δ* — optimal half-spread

    def as_dict(self) -> dict:
        return {
            "reservation": self.reservation,
            "spread": self.spread,
            "bid": self.bid,
            "ask": self.ask,
            "half_spread": self.half_spread,
        }


class AvellanedaStoikov:
    """
    Optimal market making via stochastic control (CARA utility).

    Parameters
    ----------
    gamma : float
        Absolute risk aversion. Higher γ → wider spreads, stronger inventory
        skew. Typical range: [0.01, 1.0]. γ→0 approaches risk-neutral MM.
    kappa : float
        Order arrival intensity (Poisson rate). Higher κ → more fills →
        tighter spreads (market impact term shrinks). Typical: [0.5, 5.0].
    T : float
        Trading horizon in same units as simulation time. End-of-day = 1.0.
    """

    def __init__(self, gamma: float = 0.1, kappa: float = 1.5, T: float = 1.0):
        self.gamma = float(np.clip(gamma, 1e-6, 10.0))
        self.kappa = float(np.clip(kappa, 0.01, 20.0))
        self.T = float(T)

    def quotes(self, s: float, q: int, t: float, sigma: float) -> Quotes:
        """
        Compute optimal bid/ask quotes.

        Parameters
        ----------
        s     : Current mid-price (reference price from GBM)
        q     : Current signed inventory (+long, −short)
        t     : Current simulation time ∈ [0, T]
        sigma : Current annualised volatility (may be shocked)

        Returns
        -------
        Quotes dataclass with reservation, spread, bid, ask, half_spread
        """
        tau = max(self.T - t, 1e-9)   # time remaining
        g = self.gamma
        k = self.kappa

        # ── Reservation price ────────────────────────────────────────────────
        # Inventory skew: long pos → lower r (want to sell) | short → raise r
        r = s - q * g * sigma ** 2 * tau

        # ── Optimal half-spread δ* ───────────────────────────────────────────
        # Term 1: ½·γ·σ²·(T−t)  — inventory risk compensation
        # Term 2: (1/γ)·ln(1+γ/κ) — market impact / adverse selection
        inventory_risk_term = 0.5 * g * sigma ** 2 * tau
        market_impact_term = (1.0 / g) * np.log(1.0 + g / k)
        half_spread = inventory_risk_term + market_impact_term
        half_spread = max(half_spread, 1e-8)

        return Quotes(
            reservation=r,
            spread=2.0 * half_spread,
            bid=r - half_spread,
            ask=r + half_spread,
            half_spread=half_spread,
        )

    def update_params(
        self,
        gamma: float | None = None,
        kappa: float | None = None,
    ) -> None:
        """Update model parameters (safe, clamped)."""
        if gamma is not None:
            self.gamma = float(np.clip(gamma, 1e-6, 10.0))
        if kappa is not None:
            self.kappa = float(np.clip(kappa, 0.01, 20.0))

    def spread_decomposition(self, sigma: float, t: float) -> dict:
        """
        Decompose optimal spread into inventory risk and market impact components.
        Useful for parameter panel display.
        """
        tau = max(self.T - t, 1e-9)
        inv_risk = 0.5 * self.gamma * sigma ** 2 * tau
        mkt_impact = (1.0 / self.gamma) * np.log(1.0 + self.gamma / self.kappa)
        return {
            "inventory_risk_term": inv_risk,
            "market_impact_term": mkt_impact,
            "total_half_spread": inv_risk + mkt_impact,
            "tau": tau,
        }

    def __repr__(self) -> str:
        return (f"AvellanedaStoikov(γ={self.gamma:.4f}, "
                f"κ={self.kappa:.4f}, T={self.T:.2f})")
