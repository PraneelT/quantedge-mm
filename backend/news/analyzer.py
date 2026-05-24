"""
News headline analysis using Claude claude-sonnet-4-20250514 with web search.
Returns structured shock parameters for the simulation engine.
"""
import json
import re
import anthropic

SYSTEM_PROMPT = """You are a senior quantitative analyst and market strategist with deep expertise
in Indian markets (NSE, BSE, MCX, RBI policy) and global markets (Fed, ECB, CME, crypto).

Given a news headline or topic, you will:
1. Search the web for current context and recent market developments
2. Assess the market impact across asset classes with quantitative precision
3. Return ONLY a JSON object — no markdown, no preamble, no text outside the JSON

JSON schema (return EXACTLY this structure, no extra keys):
{
  "sentiment":        "bull" | "bear" | "neutral",
  "price_shock_pct":  float,         // -10.0 to +10.0, immediate price move %
  "vol_multiplier":   float,         // 0.3 to 4.0, multiply current σ
  "confidence":       float,         // 0.0 to 1.0
  "asset_class":      string,        // most affected: "equity","rates","commodity","crypto","forex","india_equity"
  "india_impact":     string,        // specific NSE/BSE/MCX/INR impact — 1 concise sentence
  "global_impact":    string,        // specific US/EU/crypto impact — 1 concise sentence
  "reasoning":        string,        // 2-3 sentences combining web findings + quant rationale
  "affected_sectors": [string],      // e.g. ["banking","IT","auto"]
  "duration":         "intraday" | "multi-day" | "structural"
}

Rules for calibration:
- price_shock_pct: ±0.5 for minor data miss, ±2 for major surprise, ±5+ for crisis events
- vol_multiplier: 1.0 = no change, 1.5 = elevated, 2.0 = high, 3.0+ = extreme stress
- Be specific: e.g. "RBI hike 50bps → USDINR dips, banking stocks -2%, gold neutral"
- Always consider secondary effects: rate hike → bond sell-off → equity rotation
"""


def analyze_headline(headline: str, market_id: str = "") -> dict:
    """
    Analyze a news headline for quantitative market impact.

    Parameters
    ----------
    headline  : str — news headline or topic to analyze
    market_id : str — optional context (e.g. "NIFTY50", "BTCUSDT")

    Returns
    -------
    dict with keys: sentiment, price_shock_pct, vol_multiplier, confidence,
                    asset_class, india_impact, global_impact, reasoning,
                    affected_sectors, duration
    """
    client = anthropic.Anthropic()

    context = f"Current instrument context: {market_id}. " if market_id else ""
    user_message = f'{context}Analyze this news for quantitative market impact: "{headline}"'

    msg = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1000,
        tools=[{"type": "web_search_20250305", "name": "web_search"}],
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    # Extract text blocks (may include tool_use blocks from web search)
    text = "".join(
        block.text for block in msg.content
        if hasattr(block, "text")
    ).strip()

    if not text:
        raise ValueError("Claude returned no text response")

    # Strip any markdown fences
    clean = re.sub(r"```(?:json)?|```", "", text).strip()

    # Extract JSON object
    match = re.search(r"\{[\s\S]*\}", clean)
    if not match:
        raise ValueError(f"No JSON object found in response: {text[:300]}")

    result: dict = json.loads(match.group())

    # Validate and clamp all numeric fields
    result["price_shock_pct"] = float(
        max(-10.0, min(10.0, float(result.get("price_shock_pct", 0.0))))
    )
    result["vol_multiplier"] = float(
        max(0.3, min(4.0, float(result.get("vol_multiplier", 1.0))))
    )
    result["confidence"] = float(
        max(0.0, min(1.0, float(result.get("confidence", 0.5))))
    )

    # Ensure required string fields
    for field in ("sentiment", "asset_class", "india_impact", "global_impact",
                  "reasoning", "duration"):
        result.setdefault(field, "")

    result.setdefault("affected_sectors", [])

    # Validate enum fields
    if result["sentiment"] not in ("bull", "bear", "neutral"):
        result["sentiment"] = "neutral"
    if result["duration"] not in ("intraday", "multi-day", "structural"):
        result["duration"] = "intraday"

    return result


def analyze_headline_mock(headline: str, market_id: str = "") -> dict:
    """
    Fallback mock analysis when Claude API is unavailable.
    Uses simple keyword heuristics — NOT for production.
    """
    headline_lower = headline.lower()
    sentiment = "neutral"
    price_shock = 0.0
    vol_mult = 1.2
    sectors = ["equity"]

    bearish_keywords = ["crash", "collapse", "recession", "default", "crisis",
                        "rate hike", "sanctions", "war", "pandemic", "ban"]
    bullish_keywords = ["rate cut", "stimulus", "beat", "record", "rally",
                        "approval", "deal", "merger", "upgrade", "growth"]

    bear_score = sum(1 for kw in bearish_keywords if kw in headline_lower)
    bull_score = sum(1 for kw in bullish_keywords if kw in headline_lower)

    if bear_score > bull_score:
        sentiment = "bear"
        price_shock = -bear_score * 0.8
        vol_mult = 1.0 + bear_score * 0.3
        sectors = ["equity", "rates"]
    elif bull_score > bear_score:
        sentiment = "bull"
        price_shock = bull_score * 0.6
        vol_mult = 1.0 + bull_score * 0.1
        sectors = ["equity"]

    if "rbi" in headline_lower or "nse" in headline_lower or "sebi" in headline_lower:
        sectors.append("india_equity")

    return {
        "sentiment": sentiment,
        "price_shock_pct": max(-10.0, min(10.0, price_shock)),
        "vol_multiplier": max(0.3, min(4.0, vol_mult)),
        "confidence": 0.4,
        "asset_class": "equity",
        "india_impact": f"Heuristic analysis: {sentiment} signal for Indian markets.",
        "global_impact": f"Heuristic analysis: {sentiment} signal for global markets.",
        "reasoning": f"Mock analysis based on keywords. Headline: '{headline}'",
        "affected_sectors": list(set(sectors)),
        "duration": "intraday",
    }
