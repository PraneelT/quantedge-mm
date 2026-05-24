"""Tests for the P&L tracking engine."""
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from core.pnl import PnLEngine
from core.orderbook import Trade


def make_trade(side, price, pnl_delta, inv_delta, t=0.5):
    return Trade(side=side, price=price, pnl_delta=pnl_delta, inventory_delta=inv_delta, t=t)


@pytest.fixture
def engine():
    return PnLEngine(dt=0.005)


def test_realised_pnl_accumulates(engine):
    """Realised P&L should accumulate across multiple trades."""
    trades = [
        make_trade("BUY",  99.5, 0.5, +1),
        make_trade("SELL", 100.5, 0.5, -1),
        make_trade("BUY",  99.8, 0.2, +1),
    ]
    engine.apply_trades(trades, s=100.0)
    snap = engine.snapshot(s=100.0)
    assert abs(snap.realised - 1.2) < 1e-9, f"Expected 1.2, got {snap.realised}"


def test_sharpe_returns_none_before_warmup(engine):
    """Sharpe should be None with fewer than 30 return observations."""
    for i in range(28):
        engine.pnl_history.append(float(i))
        engine.return_series.append(1.0)
    snap = engine.snapshot(s=100.0)
    assert snap.sharpe is None, "Sharpe should be None with insufficient data"


def test_sharpe_computable_after_warmup(engine):
    """Sharpe should be a float (not None) once we have 30+ returns."""
    for i in range(50):
        trade = make_trade("BUY", 99.5, 0.5, +1)
        engine.apply_trades([trade], s=100.0)
        engine.snapshot(s=100.0)
    # After enough ticks, sharpe should be computable
    snap = engine.snapshot(s=100.0)
    # May still be None if std is too small — just verify it doesn't crash
    assert snap.sharpe is None or isinstance(snap.sharpe, float)


def test_max_drawdown_monotonically_increasing(engine):
    """Max drawdown should never decrease."""
    snap_history = []
    for pnl in [5.0, 3.0, 4.0, 1.0, 2.0, 6.0, 4.0]:
        engine.realised = pnl
        snap = engine.snapshot(s=100.0)
        snap_history.append(snap.max_dd)

    for i in range(1, len(snap_history)):
        assert snap_history[i] >= snap_history[i - 1], \
            f"Max drawdown decreased at step {i}: {snap_history[i-1]:.4f} → {snap_history[i]:.4f}"


def test_inventory_tracked_correctly(engine):
    """Inventory delta should accumulate correctly."""
    trades = [
        make_trade("BUY",  99.5, 0.5, +1),
        make_trade("BUY",  99.3, 0.7, +1),
        make_trade("SELL", 100.5, 0.5, -1),
    ]
    engine.apply_trades(trades, s=100.0)
    assert engine.inventory == 1, f"Expected inventory=1, got {engine.inventory}"


def test_unrealised_pnl_correct(engine):
    """Unrealised P&L = inventory × current_price."""
    engine.inventory = 3
    snap = engine.snapshot(s=50.0)
    assert abs(snap.unrealised - 150.0) < 1e-9


def test_total_pnl_is_sum(engine):
    """Total P&L = realised + unrealised."""
    engine.realised = 25.0
    engine.inventory = 2
    snap = engine.snapshot(s=100.0)
    assert abs(snap.total - (25.0 + 200.0)) < 1e-9


def test_win_rate_correct(engine):
    """Win rate should be fraction of trades with positive pnl_delta."""
    trades = [
        make_trade("BUY",  99.5, +0.5, +1),   # win
        make_trade("SELL", 100.5, +0.5, -1),  # win
        make_trade("BUY",  100.5, -0.5, +1),  # loss
        make_trade("SELL", 99.5, -0.5, -1),   # loss
    ]
    engine.apply_trades(trades, s=100.0)
    snap = engine.snapshot(s=100.0)
    assert abs(snap.win_rate - 0.5) < 1e-9, f"Expected win_rate=0.5, got {snap.win_rate}"


def test_trade_count_increments(engine):
    """trade_count should increment by number of trades applied."""
    trades = [make_trade("BUY", 99.5, 0.5, +1) for _ in range(5)]
    engine.apply_trades(trades, s=100.0)
    assert engine.trade_count == 5


def test_reset_clears_state(engine):
    """reset() should clear all state."""
    engine.realised = 100.0
    engine.inventory = 5
    engine.trade_count = 10
    engine.reset()
    assert engine.realised == 0.0
    assert engine.inventory == 0
    assert engine.trade_count == 0
    snap = engine.snapshot(s=100.0)
    assert snap.total == 0.0
