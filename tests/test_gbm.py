"""Tests for the Geometric Brownian Motion price simulation engine."""
import pytest
import numpy as np
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from core.gbm import GBMEngine


@pytest.fixture
def engine():
    return GBMEngine(s0=100.0, sigma=0.2, dt=0.005)


def test_gbm_price_always_positive(engine):
    """GBM price must never go negative or zero."""
    for _ in range(1000):
        s = engine.step()
        assert s > 0, f"Price went non-positive: {s}"


def test_gbm_mean_approximately_zero_drift():
    """With zero drift (pure GBM), log returns should have mean ≈ 0."""
    np.random.seed(42)
    eng = GBMEngine(s0=100.0, sigma=0.2, dt=0.001)
    log_returns = []
    prev = eng.s
    for _ in range(5000):
        s = eng.step()
        log_returns.append(np.log(s / prev))
        prev = s
    mean_lr = np.mean(log_returns)
    # Expected mean = -0.5*σ²*dt ≈ -0.00002 — very close to zero
    assert abs(mean_lr) < 0.001, f"Log return mean too large: {mean_lr}"


def test_vol_shock_applies_correctly(engine):
    """apply_vol_shock multiplies sigma correctly and clamps to [0.01, 5.0]."""
    engine.apply_vol_shock(2.0)
    assert abs(engine.sigma - 0.4) < 1e-9, f"Expected 0.4, got {engine.sigma}"

    engine.apply_vol_shock(100.0)
    assert engine.sigma <= 5.0, "Sigma should be clamped to 5.0"

    engine.apply_vol_shock(0.0)
    assert engine.sigma >= 0.01, "Sigma should be clamped to 0.01"


def test_price_shock_applies_correctly(engine):
    """apply_price_shock moves price by correct percentage."""
    initial = engine.s
    engine.apply_price_shock(10.0)
    assert abs(engine.s - initial * 1.1) < 1e-6, \
        f"Expected {initial * 1.1:.4f}, got {engine.s:.4f}"

    engine.apply_price_shock(-50.0)
    assert engine.s > 0, "Price should remain positive after negative shock"


def test_reset_vol(engine):
    """reset_vol restores sigma to base_sigma."""
    engine.apply_vol_shock(3.0)
    assert engine.sigma != engine.base_sigma
    engine.reset_vol()
    assert engine.sigma == engine.base_sigma


def test_time_advances_monotonically(engine):
    """t should increase by dt each step."""
    for i in range(10):
        engine.step()
        assert abs(engine.t - (i + 1) * engine.dt) < 1e-10


def test_price_history_grows(engine):
    """price_history should grow by 1 each step."""
    initial_len = len(engine.price_history)
    engine.step()
    assert len(engine.price_history) == initial_len + 1


def test_reset_restores_state(engine):
    """reset() should restore s, sigma, t to initial values."""
    for _ in range(100):
        engine.step()
    engine.apply_vol_shock(2.0)
    engine.reset()
    assert engine.s == engine.s0
    assert engine.sigma == engine.base_sigma
    assert engine.t == 0.0


def test_invalid_init():
    """Constructor should reject non-positive inputs."""
    with pytest.raises(ValueError):
        GBMEngine(s0=-100.0, sigma=0.2)
    with pytest.raises(ValueError):
        GBMEngine(s0=100.0, sigma=-0.1)
    with pytest.raises(ValueError):
        GBMEngine(s0=100.0, sigma=0.2, dt=-0.001)


def test_volatility_scaling():
    """Higher sigma should produce wider price distribution."""
    np.random.seed(123)
    n_steps = 500

    eng_low = GBMEngine(s0=100.0, sigma=0.1, dt=0.005)
    eng_high = GBMEngine(s0=100.0, sigma=0.8, dt=0.005)

    prices_low = [eng_low.step() for _ in range(n_steps)]
    prices_high = [eng_high.step() for _ in range(n_steps)]

    std_low = np.std(prices_low)
    std_high = np.std(prices_high)

    assert std_high > std_low, "Higher vol should produce wider price range"
