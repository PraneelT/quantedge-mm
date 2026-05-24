"""
Apply news-derived shocks to active simulation state.
"""
from ..core.simulation import SimulationState


def apply_shock_to_simulation(
    state: SimulationState,
    analysis: dict,
    headline: str,
) -> dict:
    """
    Apply news analysis results to the simulation state.

    Parameters
    ----------
    state    : Active SimulationState
    analysis : Output from analyzer.analyze_headline()
    headline : Original headline text

    Returns
    -------
    dict describing what was applied
    """
    price_shock_pct: float = analysis.get("price_shock_pct", 0.0)
    vol_multiplier: float = analysis.get("vol_multiplier", 1.0)

    event = state.apply_news_shock(
        price_pct=price_shock_pct,
        vol_mult=vol_multiplier,
        headline=headline,
        news_data={
            "sentiment": analysis.get("sentiment", "neutral"),
            "confidence": analysis.get("confidence", 0.5),
            "asset_class": analysis.get("asset_class", ""),
            "india_impact": analysis.get("india_impact", ""),
            "global_impact": analysis.get("global_impact", ""),
            "reasoning": analysis.get("reasoning", ""),
            "affected_sectors": analysis.get("affected_sectors", []),
            "duration": analysis.get("duration", "intraday"),
        },
    )

    return {
        "status": "shock_applied",
        "event": event,
        "analysis": analysis,
    }
