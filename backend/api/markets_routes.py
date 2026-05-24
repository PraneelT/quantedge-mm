"""
Markets registry API endpoints.
"""
from fastapi import APIRouter, HTTPException
from typing import Any

from ..markets.registry import (
    MARKET_REGISTRY,
    ALL_MARKETS,
    get_markets_by_country,
    get_markets_by_type,
    all_markets_dict,
)

router = APIRouter(prefix="/markets", tags=["markets"])


@router.get("/")
def list_markets(
    country: str | None = None,
    asset_type: str | None = None,
    exchange: str | None = None,
) -> list[dict]:
    """List all markets with optional filters."""
    markets = ALL_MARKETS

    if country:
        markets = [m for m in markets if m.country == country.upper()]
    if asset_type:
        markets = [m for m in markets if m.asset_type == asset_type.lower()]
    if exchange:
        markets = [m for m in markets if m.exchange.upper() == exchange.upper()]

    return [m.as_dict() for m in markets]


@router.get("/india")
def list_indian_markets() -> list[dict]:
    """List all Indian market instruments."""
    return [m.as_dict() for m in get_markets_by_country("IN")]


@router.get("/global")
def list_global_markets() -> list[dict]:
    """List all global market instruments."""
    markets = [m for m in ALL_MARKETS if m.country != "IN"]
    return [m.as_dict() for m in markets]


@router.get("/{market_id}")
def get_market(market_id: str) -> dict[str, Any]:
    """Get specification for a single market instrument."""
    spec = MARKET_REGISTRY.get(market_id.upper())
    if spec is None:
        raise HTTPException(
            status_code=404,
            detail=f"Market '{market_id}' not found. "
                   f"Available: {list(MARKET_REGISTRY.keys())}",
        )
    return spec.as_dict()


@router.get("/meta/exchanges")
def list_exchanges() -> list[str]:
    """List all available exchanges."""
    return sorted(set(m.exchange for m in ALL_MARKETS))


@router.get("/meta/asset-types")
def list_asset_types() -> list[str]:
    """List all asset types."""
    return sorted(set(m.asset_type for m in ALL_MARKETS))
