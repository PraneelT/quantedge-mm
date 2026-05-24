"""
Global market instrument specifications.
Covers US Equity (NYSE/NASDAQ), US Futures (CME), Forex, Crypto, European.
"""
from .india import MarketSpec

GLOBAL_MARKETS: list[MarketSpec] = [
    # ── US Equity — NASDAQ ────────────────────────────────────────────────────
    MarketSpec(
        "AAPL", "Apple Inc.", "NASDAQ", "US", "USD", "$",
        "equity", 185.0, 0.22, 0.01, 1, 2, "09:30", "16:00",
        "World's largest company — iPhone, Mac, Services ecosystem",
    ),
    MarketSpec(
        "NVDA", "NVIDIA Corporation", "NASDAQ", "US", "USD", "$",
        "equity", 875.0, 0.45, 0.01, 1, 2, "09:30", "16:00",
        "AI GPU leader — data center, gaming, automotive",
    ),
    MarketSpec(
        "MSFT", "Microsoft Corporation", "NASDAQ", "US", "USD", "$",
        "equity", 415.0, 0.20, 0.01, 1, 2, "09:30", "16:00",
        "Cloud (Azure), software, AI — Copilot, OpenAI partnership",
    ),
    MarketSpec(
        "TSLA", "Tesla Inc.", "NASDAQ", "US", "USD", "$",
        "equity", 245.0, 0.55, 0.01, 1, 2, "09:30", "16:00",
        "EV and energy storage — extremely high retail sentiment vol",
    ),
    MarketSpec(
        "AMZN", "Amazon.com Inc.", "NASDAQ", "US", "USD", "$",
        "equity", 185.0, 0.28, 0.01, 1, 2, "09:30", "16:00",
        "E-commerce + AWS cloud market leader — Prime ecosystem",
    ),
    MarketSpec(
        "GOOGL", "Alphabet Inc.", "NASDAQ", "US", "USD", "$",
        "equity", 175.0, 0.25, 0.01, 1, 2, "09:30", "16:00",
        "Google Search, YouTube, GCP, Waymo, DeepMind",
    ),
    MarketSpec(
        "META", "Meta Platforms", "NASDAQ", "US", "USD", "$",
        "equity", 510.0, 0.35, 0.01, 1, 2, "09:30", "16:00",
        "Facebook, Instagram, WhatsApp — metaverse pivot",
    ),
    # ── US Equity — NYSE ─────────────────────────────────────────────────────
    MarketSpec(
        "JPM", "JPMorgan Chase", "NYSE", "US", "USD", "$",
        "equity", 205.0, 0.22, 0.01, 1, 2, "09:30", "16:00",
        "Largest US bank — investment banking, consumer, markets",
    ),
    MarketSpec(
        "GS", "Goldman Sachs", "NYSE", "US", "USD", "$",
        "equity", 460.0, 0.28, 0.01, 1, 2, "09:30", "16:00",
        "Premier investment bank — trading, advisory, asset mgmt",
    ),
    MarketSpec(
        "BAC", "Bank of America", "NYSE", "US", "USD", "$",
        "equity", 38.0, 0.25, 0.01, 1, 2, "09:30", "16:00",
        "Second largest US bank — rate sensitive, consumer focus",
    ),
    MarketSpec(
        "XOM", "Exxon Mobil", "NYSE", "US", "USD", "$",
        "equity", 115.0, 0.25, 0.01, 1, 2, "09:30", "16:00",
        "Largest US energy company — oil & gas, chemicals",
    ),
    # ── US Futures (CME) ─────────────────────────────────────────────────────
    MarketSpec(
        "ES", "E-mini S&P 500", "CME", "US", "USD", "$",
        "futures", 5200.0, 0.16, 0.25, 1, 2, "18:00", "17:00",
        "Benchmark US equity futures — $50 × index, near 24h",
    ),
    MarketSpec(
        "NQ", "E-mini NASDAQ-100", "CME", "US", "USD", "$",
        "futures", 18500.0, 0.22, 0.25, 1, 2, "18:00", "17:00",
        "Tech-heavy futures — $20 × index, driven by FAANG moves",
    ),
    MarketSpec(
        "GC", "Gold Futures", "CME", "US", "USD", "$",
        "commodity", 2350.0, 0.14, 0.10, 1, 2, "18:00", "17:00",
        "COMEX Gold — 100 troy oz per contract, safe haven",
    ),
    MarketSpec(
        "CL", "WTI Crude Oil", "CME", "US", "USD", "$",
        "commodity", 82.0, 0.32, 0.01, 1000, 2, "18:00", "17:00",
        "Light sweet crude — 1000 barrels, OPEC and geopolitics",
    ),
    MarketSpec(
        "ZN", "10-Year T-Note", "CME", "US", "USD", "$",
        "futures", 109.5, 0.08, 0.015625, 1, 4, "18:00", "17:00",
        "US Treasury futures — Fed policy, rates, duration risk",
    ),
    # ── Forex ─────────────────────────────────────────────────────────────────
    MarketSpec(
        "EURUSD", "EUR/USD", "FX", "GLOBAL", "USD", "$",
        "forex", 1.0850, 0.07, 0.0001, 100000, 4, "00:00", "23:59",
        "Most liquid forex pair — ECB vs Fed policy divergence",
    ),
    MarketSpec(
        "GBPUSD", "GBP/USD", "FX", "GLOBAL", "USD", "$",
        "forex", 1.2650, 0.08, 0.0001, 100000, 4, "00:00", "23:59",
        "Cable — BoE vs Fed, Brexit aftermath, UK macro",
    ),
    MarketSpec(
        "USDJPY", "USD/JPY", "FX", "GLOBAL", "JPY", "¥",
        "forex", 150.50, 0.07, 0.01, 100000, 2, "00:00", "23:59",
        "Dollar/Yen — BoJ yield curve control, carry trade unwind",
    ),
    MarketSpec(
        "USDCHF", "USD/CHF", "FX", "GLOBAL", "CHF", "Fr",
        "forex", 0.9050, 0.07, 0.0001, 100000, 4, "00:00", "23:59",
        "Swissie — SNB intervention, safe haven flows",
    ),
    MarketSpec(
        "AUDUSD", "AUD/USD", "FX", "GLOBAL", "USD", "$",
        "forex", 0.6550, 0.09, 0.0001, 100000, 4, "00:00", "23:59",
        "Aussie — commodity-linked, China growth proxy",
    ),
    # ── Crypto ───────────────────────────────────────────────────────────────
    MarketSpec(
        "BTCUSDT", "Bitcoin / USDT", "BINANCE", "GLOBAL", "USD", "$",
        "crypto", 65000.0, 0.75, 1.0, 1, 2, "00:00", "23:59",
        "Digital gold — highest crypto liquidity, ETF flows, halving",
    ),
    MarketSpec(
        "ETHUSDT", "Ethereum / USDT", "BINANCE", "GLOBAL", "USD", "$",
        "crypto", 3400.0, 0.80, 0.01, 1, 2, "00:00", "23:59",
        "Smart contract platform — DeFi, staking yield, L2 ecosystem",
    ),
    MarketSpec(
        "SOLUSDT", "Solana / USDT", "BINANCE", "GLOBAL", "USD", "$",
        "crypto", 165.0, 0.90, 0.01, 1, 2, "00:00", "23:59",
        "High-speed L1 — memecoins, NFTs, high retail speculation",
    ),
    MarketSpec(
        "BNBUSDT", "BNB / USDT", "BINANCE", "GLOBAL", "USD", "$",
        "crypto", 580.0, 0.65, 0.01, 1, 2, "00:00", "23:59",
        "Binance exchange token — fee discounts, BSC ecosystem",
    ),
    # ── European ─────────────────────────────────────────────────────────────
    MarketSpec(
        "FTSE100", "FTSE 100 Futures", "LSE", "EU", "GBP", "£",
        "futures", 8200.0, 0.16, 0.5, 10, 1, "08:00", "16:30",
        "UK blue-chip index — 100 largest LSE companies, GBP-denominated",
    ),
    MarketSpec(
        "DAX", "DAX Futures", "EUREX", "EU", "EUR", "€",
        "futures", 18500.0, 0.18, 1.0, 5, 1, "08:00", "22:00",
        "German benchmark — 40 largest DAX companies, auto-heavy",
    ),
    MarketSpec(
        "CAC40", "CAC 40 Futures", "EURONEXT", "EU", "EUR", "€",
        "futures", 8100.0, 0.17, 0.5, 10, 1, "08:00", "22:00",
        "French benchmark — luxury goods, energy, banks",
    ),
]
