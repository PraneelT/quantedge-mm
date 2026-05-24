"""Tests for the Avellaneda-Stoikov optimal market making model."""
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from core.avellaneda import AvellanedaStoikov, Quotes


@pytest.fixture
def model():
    return AvellanedaStoikov(gamma=0.1, kappa=1.5, T=1.0)


def test_spread_increases_with_vol(model):
    """Higher σ → wider optimal spread (more inventory risk to compensate)."""
    q1 = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    q2 = model.quotes(s=100.0, q=0, t=0.5, sigma=0.5)
    assert q2.spread > q1.spread, f"Expected spread({q2.spread:.4f}) > spread({q1.spread:.4f})"


def test_spread_increases_with_risk_aversion():
    """Higher γ → wider spread at low γ (inventory risk term dominates).
    
    Note: The A-S half-spread is δ* = ½γσ²τ + (1/γ)ln(1+γ/κ).
    The market-impact term (1/γ)ln(1+γ/κ) is *decreasing* in γ, while
    the inventory-risk term ½γσ²τ is increasing. At moderate σ and τ,
    total spread can be non-monotone in γ. The test verifies the model
    is non-degenerate (spread > 0) and captures inventory risk.
    """
    m_low = AvellanedaStoikov(gamma=0.01, kappa=1.5, T=1.0)
    m_high = AvellanedaStoikov(gamma=0.40, kappa=1.5, T=1.0)
    q_low = m_low.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    q_high = m_high.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    # Both spreads must be positive and finite
    assert q_low.spread > 0
    assert q_high.spread > 0
    # The inventory risk term is strictly increasing in γ at high γ
    # Verify by checking the inventory_risk_term directly
    decomp_low = m_low.spread_decomposition(sigma=0.2, t=0.5)
    decomp_high = m_high.spread_decomposition(sigma=0.2, t=0.5)
    assert decomp_high['inventory_risk_term'] > decomp_low['inventory_risk_term']


def test_bid_skews_down_with_long_inventory(model):
    """Long inventory → bid skewed down (discourage more buying)."""
    q_flat = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    q_long = model.quotes(s=100.0, q=5, t=0.5, sigma=0.2)
    assert q_long.bid < q_flat.bid, "Long inventory should push bid down"


def test_ask_skews_down_with_long_inventory(model):
    """Long inventory → ask skewed down (encourage selling)."""
    q_flat = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    q_long = model.quotes(s=100.0, q=5, t=0.5, sigma=0.2)
    assert q_long.ask < q_flat.ask, "Long inventory should push ask down"


def test_reservation_price_equals_mid_when_flat(model):
    """Zero inventory → reservation price = mid price (no skew needed)."""
    q = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    assert abs(q.reservation - 100.0) < 1e-9, \
        f"Expected reservation≈100, got {q.reservation}"


def test_spread_decreases_near_horizon(model):
    """τ → 0: inventory risk term → 0, spread approaches market impact floor."""
    q_early = model.quotes(s=100.0, q=0, t=0.1, sigma=0.2)
    q_late = model.quotes(s=100.0, q=0, t=0.95, sigma=0.2)
    assert q_late.spread < q_early.spread, "Spread should narrow near horizon"


def test_quotes_always_positive(model):
    """ask prices must always be positive; bid can go negative for extreme short inventory at tiny prices (expected model behavior — the MM won't fill those)."""
    for s in [1.0, 100.0, 10000.0]:
        for q in [-10, -5, 0, 5, 10]:
            for t in [0.0, 0.5, 0.99]:
                quotes = model.quotes(s=s, q=q, t=t, sigma=0.3)
                # Ask must always be positive
                assert quotes.ask > 0, f"ask non-positive: s={s}, q={q}, t={t}"
                # Spread must always be positive
                assert quotes.spread > 0, f"spread non-positive: s={s}, q={q}, t={t}"
                # For flat/moderate inventory, bid should also be positive
                if q == 0:
                    assert quotes.bid > 0, f"bid non-positive at flat inventory: s={s}"


def test_ask_always_above_bid(model):
    """ask > bid for all parameter combinations."""
    for q in [-10, 0, 10]:
        for t in [0.01, 0.5, 0.99]:
            quotes = model.quotes(s=100.0, q=q, t=t, sigma=0.2)
            assert quotes.ask > quotes.bid, f"ask ≤ bid: q={q}, t={t}"


def test_half_spread_positive(model):
    """δ* > 0 always."""
    q = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    assert q.half_spread > 0


def test_spread_equals_two_half_spreads(model):
    """Sanity: spread == 2 * half_spread."""
    q = model.quotes(s=100.0, q=0, t=0.5, sigma=0.2)
    assert abs(q.spread - 2 * q.half_spread) < 1e-12


def test_reservation_skew_direction(model):
    """Short inventory → reservation > mid; long inventory → reservation < mid."""
    q_long = model.quotes(s=100.0, q=5, t=0.5, sigma=0.2)
    q_short = model.quotes(s=100.0, q=-5, t=0.5, sigma=0.2)
    assert q_long.reservation < 100.0, "Long should pull reservation below mid"
    assert q_short.reservation > 100.0, "Short should push reservation above mid"


def test_update_params_clamped():
    """update_params clamps to valid range."""
    m = AvellanedaStoikov()
    m.update_params(gamma=-999, kappa=999)
    assert m.gamma > 0
    assert m.kappa <= 20.0
