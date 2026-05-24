"""
Simulation REST API endpoints.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Any

from ..core.simulation import SimulationState, run_tick

router = APIRouter(prefix="/sim", tags=["simulation"])


class StartRequest(BaseModel):
    market_id: str = "NIFTY50"
    gamma: float = Field(default=0.10, ge=0.001, le=10.0)
    kappa: float = Field(default=1.50, ge=0.01, le=20.0)
    T: float = Field(default=1.00, ge=0.1, le=10.0)
    dt: float = Field(default=0.005, ge=0.0001, le=0.1)


class UpdateParamsRequest(BaseModel):
    gamma: float | None = None
    kappa: float | None = None
    sigma: float | None = None


class ShockRequest(BaseModel):
    price_pct: float = Field(default=0.0, ge=-50.0, le=50.0)
    vol_mult: float = Field(default=1.0, ge=0.1, le=10.0)
    headline: str = ""


# Module-level state store (single session — extend to dict[session_id] for multi-user)
_state: SimulationState | None = None


@router.post("/start")
def start_sim(req: StartRequest) -> dict[str, Any]:
    """Initialize a new simulation for the given market."""
    global _state
    try:
        _state = SimulationState(
            market_id=req.market_id,
            gamma=req.gamma,
            kappa=req.kappa,
            T=req.T,
            dt=req.dt,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "status": "started",
        "market_id": _state.market.id,
        "market_name": _state.market.name,
        "exchange": _state.market.exchange,
        "currency_sym": _state.market.currency_sym,
        "default_price": _state.market.default_price,
        "default_sigma": _state.market.default_sigma,
        "session_open": _state.market.session_open,
        "session_close": _state.market.session_close,
        "asset_type": _state.market.asset_type,
    }


@router.post("/tick")
def tick_sim() -> dict[str, Any]:
    """Advance simulation by one tick. Call repeatedly (e.g. every 200ms)."""
    if _state is None:
        raise HTTPException(status_code=400, detail="No active simulation. Call /sim/start first.")
    if _state.done:
        raise HTTPException(status_code=400, detail="Simulation complete. Call /sim/reset to restart.")
    return run_tick(_state)


@router.post("/reset")
def reset_sim() -> dict[str, str]:
    """Reset and clear the active simulation."""
    global _state
    _state = None
    return {"status": "reset"}


@router.post("/shock")
def apply_shock(req: ShockRequest) -> dict[str, Any]:
    """Apply a manual price/vol shock to the active simulation."""
    if _state is None:
        raise HTTPException(status_code=400, detail="No active simulation")
    event = _state.apply_news_shock(
        price_pct=req.price_pct,
        vol_mult=req.vol_mult,
        headline=req.headline,
    )
    return {"status": "shock_applied", "event": event}


@router.post("/params")
def update_params(req: UpdateParamsRequest) -> dict[str, Any]:
    """Live-update simulation parameters (γ, κ, σ) without resetting."""
    if _state is None:
        raise HTTPException(status_code=400, detail="No active simulation")
    _state.update_params(gamma=req.gamma, kappa=req.kappa, sigma=req.sigma)
    return {
        "status": "updated",
        "gamma": _state.model.gamma,
        "kappa": _state.model.kappa,
        "sigma": _state.gbm.sigma,
    }


@router.get("/state")
def get_state() -> dict[str, Any]:
    """Get current simulation state summary."""
    if _state is None:
        return {"running": False}
    return {
        "running": not _state.done,
        "market_id": _state.market.id,
        "t": _state.gbm.t,
        "tick_count": _state.tick_count,
        "inventory": _state.pnl.inventory,
        "realised_pnl": _state.pnl.realised,
        "sigma": _state.gbm.sigma,
        "news_events": len(_state.news_events),
    }
