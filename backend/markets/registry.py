"""
Unified market registry combining all Indian and global instruments.
"""
from .india import INDIAN_MARKETS, MarketSpec
from .global_markets import GLOBAL_MARKETS

# Build lookup dict: id → MarketSpec
MARKET_REGISTRY: dict[str, MarketSpec] = {
    spec.id: spec
    for spec in INDIAN_MARKETS + GLOBAL_MARKETS
}

ALL_MARKETS: list[MarketSpec] = INDIAN_MARKETS + GLOBAL_MARKETS


def get_market(market_id: str) -> MarketSpec | None:
    return MARKET_REGISTRY.get(market_id)


def get_markets_by_country(country: str) -> list[MarketSpec]:
    return [m for m in ALL_MARKETS if m.country == country]


def get_markets_by_type(asset_type: str) -> list[MarketSpec]:
    return [m for m in ALL_MARKETS if m.asset_type == asset_type]


def get_markets_by_exchange(exchange: str) -> list[MarketSpec]:
    return [m for m in ALL_MARKETS if m.exchange.upper() == exchange.upper()]


def all_markets_dict() -> list[dict]:
    return [m.as_dict() for m in ALL_MARKETS]
