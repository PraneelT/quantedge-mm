"""
News analysis API endpoints.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any

from ..news.analyzer import analyze_headline, analyze_headline_mock
from ..news.shock import apply_shock_to_simulation
from ..api.simulation_routes import _state as get_state_ref

router = APIRouter(prefix="/news", tags=["news"])


class NewsRequest(BaseModel):
    headline: str
    market_id: str = ""
    apply_to_sim: bool = True
    use_mock: bool = False    # True = skip Claude API (for offline testing)


@router.post("/analyze")
def analyze_news(req: NewsRequest) -> dict[str, Any]:
    """
    Analyze a news headline using Claude + web search.
    Optionally applies the resulting shock to the active simulation.
    """
    if not req.headline.strip():
        raise HTTPException(status_code=400, detail="Headline cannot be empty")

    # Analyze headline
    try:
        if req.use_mock:
            analysis = analyze_headline_mock(req.headline, req.market_id)
        else:
            analysis = analyze_headline(req.headline, req.market_id)
    except Exception as e:
        # Fallback to mock on API error
        try:
            analysis = analyze_headline_mock(req.headline, req.market_id)
            analysis["_fallback"] = True
            analysis["_error"] = str(e)
        except Exception as fallback_err:
            raise HTTPException(
                status_code=500,
                detail=f"Analysis failed: {e}. Fallback also failed: {fallback_err}",
            )

    response: dict[str, Any] = {
        "headline": req.headline,
        "analysis": analysis,
        "shock_applied": False,
    }

    # Apply to simulation if requested and simulation is active
    # Note: _state is module-level in simulation_routes; import here
    from ..api.simulation_routes import _state as sim_state
    if req.apply_to_sim and sim_state is not None and not sim_state.done:
        shock_result = apply_shock_to_simulation(sim_state, analysis, req.headline)
        response["shock_applied"] = True
        response["shock_event"] = shock_result["event"]

    return response
