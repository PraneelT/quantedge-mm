"""
Geometric Brownian Motion price simulation engine.
Uses Euler-Maruyama discretization: S(t+Δt) = S(t) × exp(−½σ²Δt + σ√Δt × Z)
"""
import numpy as np


class GBMEngine:
    """Euler-Maruyama Geometric Brownian Motion price simulation."""

    def __init__(self, s0: float, sigma: float, dt: float = 0.005):
        if s0 <= 0:
            raise ValueError(f"Initial price must be positive, got {s0}")
        if sigma <= 0:
            raise ValueError(f"Sigma must be positive, got {sigma}")
        if dt <= 0:
            raise ValueError(f"dt must be positive, got {dt}")

        self.s0: float = s0
        self.s: float = s0
        self.base_sigma: float = sigma
        self.sigma: float = sigma
        self.dt: float = dt
        self.t: float = 0.0
        self._price_history: list[float] = [s0]

    def step(self) -> float:
        """Advance price by one tick using GBM discretization."""
        z = np.random.standard_normal()
        self.s *= np.exp(
            -0.5 * self.sigma ** 2 * self.dt
            + self.sigma * np.sqrt(self.dt) * z
        )
        self.s = max(self.s, 1e-6)  # floor at near-zero
        self.t += self.dt
        self._price_history.append(self.s)
        return self.s

    def apply_price_shock(self, shock_pct: float) -> float:
        """Discrete price jump from news event. shock_pct in (-100, +inf)."""
        self.s *= (1.0 + shock_pct / 100.0)
        self.s = max(self.s, 1e-6)
        self._price_history.append(self.s)
        return self.s

    def apply_vol_shock(self, multiplier: float, base_sigma: float | None = None) -> float:
        """Volatility regime change from news event."""
        base = base_sigma if base_sigma is not None else self.base_sigma
        self.sigma = float(np.clip(base * multiplier, 0.01, 5.0))
        return self.sigma

    def reset_vol(self) -> None:
        """Restore volatility to base level."""
        self.sigma = self.base_sigma

    def reset(self) -> None:
        """Reset simulation to initial state."""
        self.s = self.s0
        self.sigma = self.base_sigma
        self.t = 0.0
        self._price_history = [self.s0]

    @property
    def price_history(self) -> list[float]:
        return self._price_history.copy()

    def __repr__(self) -> str:
        return (f"GBMEngine(s={self.s:.4f}, sigma={self.sigma:.4f}, "
                f"t={self.t:.4f}, dt={self.dt})")
