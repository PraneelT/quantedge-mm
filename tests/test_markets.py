"""Tests for market instrument specifications."""
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from markets.india import INDIAN_MARKETS, MarketSpec
from markets.global_markets import GLOBAL_MARKETS
from markets.registry import MARKET_REGISTRY, ALL_MARKETS, get_market


ALL = INDIAN_MARKETS + GLOBAL_MARKETS


def test_all_indian_markets_have_valid_specs():
    """Every Indian market must have all required fields populated."""
    assert len(INDIAN_MARKETS) > 0, "No Indian markets defined"
    for m in INDIAN_MARKETS:
        assert m.id, f"Empty ID in Indian market"
        assert m.name, f"Empty name for {m.id}"
        assert m.exchange in ("NSE", "BSE", "MCX"), f"Unexpected exchange for {m.id}: {m.exchange}"
        assert m.country == "IN", f"Expected country=IN for {m.id}"
        assert m.currency == "INR", f"Expected INR for Indian market {m.id}"
        assert m.currency_sym == "₹", f"Expected ₹ symbol for {m.id}"


def test_all_global_markets_have_valid_specs():
    """Every global market must have all required fields populated."""
    assert len(GLOBAL_MARKETS) > 0, "No global markets defined"
    for m in GLOBAL_MARKETS:
        assert m.id, f"Empty ID in global market"
        assert m.name, f"Empty name for {m.id}"
        assert m.country in ("US", "EU", "GLOBAL"), f"Unexpected country for {m.id}: {m.country}"


def test_tick_size_positive_for_all():
    """tick_size must be > 0 for all instruments."""
    for m in ALL:
        assert m.tick_size > 0, f"Non-positive tick_size for {m.id}: {m.tick_size}"


def test_lot_size_positive_for_all():
    """lot_size must be >= 1 for all instruments."""
    for m in ALL:
        assert m.lot_size >= 1, f"Invalid lot_size for {m.id}: {m.lot_size}"


def test_default_price_positive_for_all():
    """default_price must be > 0."""
    for m in ALL:
        assert m.default_price > 0, f"Non-positive default_price for {m.id}: {m.default_price}"


def test_default_sigma_positive_for_all():
    """default_sigma (annualised vol) must be > 0 and reasonable (< 5.0)."""
    for m in ALL:
        assert 0 < m.default_sigma < 5.0, \
            f"Unreasonable sigma for {m.id}: {m.default_sigma}"


def test_price_decimals_non_negative():
    """price_decimals must be >= 0."""
    for m in ALL:
        assert m.price_decimals >= 0, f"Negative price_decimals for {m.id}"


def test_no_duplicate_ids():
    """Market IDs must be unique."""
    ids = [m.id for m in ALL]
    assert len(ids) == len(set(ids)), f"Duplicate market IDs found: {[x for x in ids if ids.count(x) > 1]}"


def test_registry_contains_all_markets():
    """Registry should contain every market from both lists."""
    for m in ALL:
        assert m.id in MARKET_REGISTRY, f"{m.id} not in registry"


def test_registry_lookup():
    """get_market() should return correct spec."""
    spec = get_market("NIFTY50")
    assert spec is not None
    assert spec.id == "NIFTY50"
    assert spec.exchange == "NSE"


def test_registry_lookup_missing():
    """get_market() returns None for unknown IDs."""
    assert get_market("NONEXISTENT") is None


def test_indian_equity_has_inr_currency():
    """NSE equity instruments should all use INR."""
    nse_equity = [m for m in INDIAN_MARKETS if m.exchange == "NSE" and m.asset_type == "equity"]
    for m in nse_equity:
        assert m.currency == "INR"
        assert m.currency_sym == "₹"


def test_us_equity_has_usd_currency():
    """NASDAQ/NYSE instruments should use USD."""
    us_equity = [m for m in GLOBAL_MARKETS if m.exchange in ("NASDAQ", "NYSE")]
    for m in us_equity:
        assert m.currency == "USD"
        assert m.currency_sym == "$"


def test_crypto_has_high_volatility():
    """Crypto assets should have sigma > equity sigma."""
    crypto = [m for m in GLOBAL_MARKETS if m.asset_type == "crypto"]
    equity = [m for m in GLOBAL_MARKETS if m.asset_type == "equity"]
    assert all(c.default_sigma > 0.3 for c in crypto), "Crypto should have high volatility"
    avg_crypto_vol = sum(c.default_sigma for c in crypto) / len(crypto)
    avg_equity_vol = sum(e.default_sigma for e in equity) / len(equity)
    assert avg_crypto_vol > avg_equity_vol, "Crypto avg vol should exceed equity avg vol"


def test_session_format():
    """Session hours should be in HH:MM format."""
    for m in ALL:
        for t in (m.session_open, m.session_close):
            parts = t.split(":")
            assert len(parts) == 2, f"Invalid session format for {m.id}: {t}"
            h, mn = int(parts[0]), int(parts[1])
            assert 0 <= h <= 23, f"Invalid hour for {m.id}: {h}"
            assert 0 <= mn <= 59, f"Invalid minute for {m.id}: {mn}"


def test_mcx_commodities():
    """MCX instruments should have extended session hours."""
    mcx = [m for m in INDIAN_MARKETS if m.exchange == "MCX"]
    assert len(mcx) >= 4, "Should have at least 4 MCX instruments"
    for m in mcx:
        close_h = int(m.session_close.split(":")[0])
        assert close_h >= 23, f"MCX should trade until late evening: {m.id} closes at {m.session_close}"
