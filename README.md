# QuantEdge MM — Avellaneda-Stoikov Market Making Simulator

> **Production-grade HFT market making simulator** supporting Indian (NSE, BSE, MCX) and global markets (NYSE, NASDAQ, CME, Crypto), powered by the Avellaneda-Stoikov stochastic control model, with an AI-powered news shock engine using Claude claude-sonnet-4-20250514 + web search.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│               QuantEdge MM — System Architecture             │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  FRONTEND (React + TypeScript + Recharts)                    │
│  ┌──────────┐ ┌────────────┐ ┌──────────┐ ┌─────────────┐  │
│  │ Market   │ │ P&L +      │ │  News    │ │ Order Book  │  │
│  │ Selector │ │ Price      │ │  Engine  │ │ + Trades    │  │
│  │          │ │ Charts     │ │(Claude)  │ │             │  │
│  └────┬─────┘ └─────┬──────┘ └────┬─────┘ └──────┬──────┘  │
│       │             │             │              │           │
│       └─────────────┴─────────────┴──────────────┘           │
│                           │ REST API (JSON)                   │
├───────────────────────────┼──────────────────────────────────┤
│                           ▼                                  │
│  BACKEND (FastAPI + Python)                                  │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  /sim/start  /sim/tick  /sim/reset  /sim/shock       │    │
│  │  /news/analyze   /markets/{id}                        │    │
│  └─────────────────────────┬────────────────────────────┘    │
│                            │                                 │
│  ┌──────────┐ ┌──────────┐ │ ┌──────────┐ ┌─────────────┐  │
│  │  GBM     │ │  A-S     │ │ │ OrderBk  │ │   P&L       │  │
│  │  Engine  │ │  Model   │ │ │ (Poisson)│ │   Engine    │  │
│  └──────────┘ └──────────┘ │ └──────────┘ └─────────────┘  │
│                            │                                 │
│  ┌─────────────────────────┴────────────────────────────┐    │
│  │  Markets Registry: 40+ instruments (IN + GLOBAL)      │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  News Analyzer: Claude claude-sonnet-4-20250514 + web_search  │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

---

## Mathematical Model

### 1. GBM Price Dynamics (Euler-Maruyama)

```
S(t+Δt) = S(t) × exp(−½σ²Δt + σ√Δt × Z),   Z ~ N(0,1)
```

- **σ** is asset-class specific (equity ≈ 0.20, crypto ≈ 0.80, forex ≈ 0.07)
- σ can be updated mid-simulation via news shocks (volatility regime change)

### 2. Avellaneda-Stoikov Optimal Market Making

Reference: *Avellaneda & Stoikov (2008), "High-frequency trading in a limit order book", Quantitative Finance, 8(3), 217-224.*

**Reservation price** (inventory-adjusted mid):
```
r(s,q,t) = s − q·γ·σ²·(T−t)
```

**Optimal half-spread** (balances inventory risk + adverse selection):
```
δ*(t) = ½·γ·σ²·(T−t) + (1/γ)·ln(1 + γ/κ)
```

**Optimal quotes:**
```
bid = r − δ*
ask = r + δ*
```

**Parameter intuition:**
| Parameter | Symbol | Effect |
|-----------|--------|--------|
| Risk aversion | γ | Higher → wider spreads, stronger inventory skew |
| Arrival rate | κ | Higher → tighter spreads (more liquidity) |
| Volatility | σ | Higher → wider spreads (more inventory risk) |
| Time horizon | T−t | Decreasing → spreads narrow near close |

### 3. Order Fill Model (Poisson Process)

```
P(fill in Δt) = κ · Δt   (per side, independent)
```

Inventory hard limits: |q| ≤ 10 units.

### 4. P&L Engine

```
Realised P&L   = Σ (ask_fill − s) + Σ (s − bid_fill)
Unrealised P&L = q × S_current
Total P&L      = Realised + Unrealised
Sharpe (ann.)  = (μ_returns / σ_returns) × √(252 / dt)
```

---

## Supported Markets

### 🇮🇳 Indian Markets

| Market | Instruments | Exchange | Session (IST) |
|--------|-------------|----------|---------------|
| NSE Equity | RELIANCE, TCS, HDFCBANK, INFY, WIPRO, ITC, BAJFINANCE, ADANIENT, TATASTEEL, AXISBANK | NSE | 09:15–15:30 |
| NSE F&O | NIFTY50, BANKNIFTY, FINNIFTY, MIDCPNIFTY | NSE | 09:15–15:30 |
| MCX Commodity | GOLD, SILVER, CRUDEOIL, NATURALGAS, COPPER | MCX | 09:00–23:30/23:55 |
| NSE Currency | USDINR, EURINR, GBPINR, JPYINR | NSE | 09:00–17:00 |
| BSE | SENSEX, BSEFIN | BSE | 09:15–15:30 |

### 🌐 Global Markets

| Market | Instruments | Exchange | Session |
|--------|-------------|----------|---------|
| US Equity | AAPL, NVDA, MSFT, TSLA, AMZN, GOOGL, META, JPM, GS, BAC, XOM | NASDAQ/NYSE | 09:30–16:00 EST |
| US Futures | ES (S&P500), NQ (NASDAQ100), GC (Gold), CL (Crude), ZN (T-Note) | CME | ~24h |
| Forex | EURUSD, GBPUSD, USDJPY, USDCHF, AUDUSD | FX | 24/5 |
| Crypto | BTCUSDT, ETHUSDT, SOLUSDT, BNBUSDT | BINANCE | 24/7 |
| European | FTSE100, DAX, CAC40 | LSE/EUREX/EURONEXT | 08:00–16:30/22:00 GMT |

---

## Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- Anthropic API key (for news shock engine)

### Backend Setup

```bash
cd quantedge-mm/backend

# Install dependencies
pip install -r requirements.txt

# Set your Anthropic API key
export ANTHROPIC_API_KEY="sk-ant-..."

# Run the FastAPI server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`  
Swagger docs: `http://localhost:8000/docs`

### Frontend Setup

```bash
cd quantedge-mm/frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The UI will be available at `http://localhost:5173`

---

## Running Tests

```bash
cd quantedge-mm

# Install test dependencies
pip install pytest numpy

# Run all tests
pytest tests/ -v

# Run specific test module
pytest tests/test_avellaneda.py -v
pytest tests/test_gbm.py -v
pytest tests/test_pnl.py -v
pytest tests/test_markets.py -v
```

---

## How to Use

### 1. Start a Simulation
1. Select a market from the **Market Selector** panel (browse by region/asset type)
2. Optionally adjust γ, κ, σ in the **Parameters** panel
3. Click **▶ Start** — the simulation begins ticking

### 2. Monitor Live Metrics
- **Metrics Bar**: real-time mid price, bid/ask, spread (bps), inventory, P&L, Sharpe
- **Order Book**: synthetic L2 book with volume bars, flickers on updates
- **Price Chart**: mid/bid/ask/reservation price over simulation time
- **P&L Chart**: cumulative realised and total P&L

### 3. Use the News Shock Engine
1. Switch to the **News Engine** section
2. Type a headline or click a preset (India or Global)
3. Click **⚡ Analyze & Apply Shock** — Claude calls web search, analyzes impact
4. The result shows: sentiment, price shock %, vol multiplier, India impact, global impact
5. The shock is applied to the live simulation instantly

### 4. Controls
| Action | How |
|--------|-----|
| Start/Stop | ▶ Start / ⏸ Pause buttons (or Spacebar) |
| Reset | ↺ Reset button |
| Speed | Speed selector (0.5× to 10×) |
| Live params | Sliders in Parameters panel update without restart |
| Offline mode | Enable "Mock" checkbox in News Engine |

---

## Key Metrics Explained

| Metric | Description |
|--------|-------------|
| **Spread (bps)** | Bid-ask spread in basis points (1 bps = 0.01%) |
| **Reservation price** | Inventory-adjusted mid — the MM's internal fair value |
| **Sharpe (ann.)** | Annualised risk-adjusted return; > 1.0 is good, > 2.0 is excellent |
| **Max DD** | Maximum peak-to-trough P&L drawdown |
| **Fill Rate** | % of tick-side pairs that resulted in fills |
| **Win Rate** | % of individual fills with positive edge |
| **σ (current)** | Live volatility — changes after news shocks |

---

## Extending the Project

### Add a New Market
```python
# In backend/markets/india.py or global_markets.py
MarketSpec(
    "NIFTY_MID150", "Nifty Midcap 150", "NSE", "IN", "INR", "₹",
    "futures", 18000.0, 0.25, 0.05, 75, 2, "09:15", "15:30",
    "Midcap 150 index futures",
)
```

### Add VPIN (Volume-Synchronized Probability of Informed Trading)
```python
# In backend/core/orderbook.py
class VPINCalculator:
    def update(self, buy_volume: float, sell_volume: float) -> float:
        # VPIN = |V_buy - V_sell| / V_total
        ...
```

### Add Hawkes Process for Order Arrivals
Replace the Poisson model with a self-exciting Hawkes process:
```python
λ(t) = μ + Σ α·exp(-β(t-tᵢ))  # intensity increases after each fill
```

### Connect to Real Data Feed
```python
# Replace GBMEngine.step() with live feed
import websocket
# Subscribe to NSE/BSE WebSocket, Binance WS, etc.
```

---

## Resume Bullet Points

> Use these on your CV / LinkedIn for this project:

- Implemented **Avellaneda-Stoikov stochastic control model** for optimal bid-ask quote placement, deriving reservation prices and half-spreads with inventory adjustment under CARA utility
- Built **Geometric Brownian Motion price engine** (Euler-Maruyama) with configurable volatility by asset class (equity, crypto, forex, commodity) and mid-simulation news shock application
- Engineered **Poisson fill simulation** with independent bid/ask arrival processes, hard inventory limits, and running P&L decomposition (realised + unrealised + Sharpe + max drawdown)
- Developed **AI-powered news shock engine** using Claude claude-sonnet-4-20250514 + web search to analyze market headlines, quantify price/vol impact, and apply live parameter shocks
- Built **full-stack production application**: FastAPI (Python) backend + React/TypeScript frontend with Bloomberg-style dark terminal UI, Recharts visualizations, and real-time L2 order book
- Implemented **40+ market instruments** across NSE/BSE/MCX (Indian) and NYSE/NASDAQ/CME/Crypto/Forex (global) with correct tick sizes, lot sizes, session hours, and IST/UTC conversions
- Wrote **comprehensive pytest test suite** covering A-S model math, GBM dynamics, P&L edge cases, and market spec validation

---

## License

MIT License — free to use, modify, and distribute.

---

## References

1. Avellaneda, M., & Stoikov, S. (2008). *High-frequency trading in a limit order book*. Quantitative Finance, 8(3), 217-224.
2. Cartea, Á., Jaimungal, S., & Penalva, J. (2015). *Algorithmic and High-Frequency Trading*. Cambridge University Press.
3. Cont, R., & de Larrard, A. (2013). *Price dynamics in a Markovian limit order market*. SIAM Journal on Financial Mathematics, 4(1), 1-25.
