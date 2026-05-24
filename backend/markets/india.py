"""
Indian market instrument specifications.
Covers NSE Equity, NSE F&O, BSE, MCX Commodities, NSE Currency.
"""
from dataclasses import dataclass
from typing import Literal

MarketType = Literal["equity", "futures", "commodity", "currency", "crypto", "forex"]


@dataclass(frozen=True)
class MarketSpec:
    id: str
    name: str
    exchange: str
    country: str            # "IN" | "US" | "EU" | "GLOBAL"
    currency: str           # "INR" | "USD" | "EUR" | "GBP"
    currency_sym: str       # "₹" | "$" | "€" | "£"
    asset_type: MarketType
    default_price: float
    default_sigma: float    # annualised volatility
    tick_size: float
    lot_size: int
    price_decimals: int
    session_open: str       # "HH:MM" IST
    session_close: str      # "HH:MM" IST
    description: str

    def as_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "exchange": self.exchange,
            "country": self.country,
            "currency": self.currency,
            "currency_sym": self.currency_sym,
            "asset_type": self.asset_type,
            "default_price": self.default_price,
            "default_sigma": self.default_sigma,
            "tick_size": self.tick_size,
            "lot_size": self.lot_size,
            "price_decimals": self.price_decimals,
            "session_open": self.session_open,
            "session_close": self.session_close,
            "description": self.description,
        }


INDIAN_MARKETS: list[MarketSpec] = [
    # ── NSE Equity ──────────────────────────────────────────────────────────
    MarketSpec(
        "RELIANCE", "Reliance Industries", "NSE", "IN", "INR", "₹",
        "equity", 2850.0, 0.25, 0.05, 1, 2, "09:15", "15:30",
        "India's largest conglomerate — oil, telecom (Jio), retail",
    ),
    MarketSpec(
        "TCS", "Tata Consultancy Services", "NSE", "IN", "INR", "₹",
        "equity", 3900.0, 0.22, 0.05, 1, 2, "09:15", "15:30",
        "India's largest IT services company — global delivery model",
    ),
    MarketSpec(
        "HDFCBANK", "HDFC Bank", "NSE", "IN", "INR", "₹",
        "equity", 1650.0, 0.24, 0.05, 1, 2, "09:15", "15:30",
        "India's largest private sector bank by assets",
    ),
    MarketSpec(
        "INFY", "Infosys", "NSE", "IN", "INR", "₹",
        "equity", 1500.0, 0.23, 0.05, 1, 2, "09:15", "15:30",
        "Global IT services — digital transformation, cloud, AI",
    ),
    MarketSpec(
        "WIPRO", "Wipro", "NSE", "IN", "INR", "₹",
        "equity", 480.0, 0.26, 0.05, 1, 2, "09:15", "15:30",
        "IT services, consulting, and BPO — global footprint",
    ),
    MarketSpec(
        "ITC", "ITC Limited", "NSE", "IN", "INR", "₹",
        "equity", 445.0, 0.20, 0.05, 1, 2, "09:15", "15:30",
        "Diversified — cigarettes, FMCG, hotels, agri, paper",
    ),
    MarketSpec(
        "BAJFINANCE", "Bajaj Finance", "NSE", "IN", "INR", "₹",
        "equity", 7200.0, 0.30, 0.05, 1, 2, "09:15", "15:30",
        "India's leading NBFC — consumer and SME lending",
    ),
    MarketSpec(
        "ADANIENT", "Adani Enterprises", "NSE", "IN", "INR", "₹",
        "equity", 2800.0, 0.45, 0.05, 1, 2, "09:15", "15:30",
        "Adani Group flagship — infrastructure, airports, energy",
    ),
    MarketSpec(
        "TATASTEEL", "Tata Steel", "NSE", "IN", "INR", "₹",
        "equity", 165.0, 0.35, 0.05, 1, 2, "09:15", "15:30",
        "India's largest steel producer — global operations",
    ),
    MarketSpec(
        "AXISBANK", "Axis Bank", "NSE", "IN", "INR", "₹",
        "equity", 1120.0, 0.28, 0.05, 1, 2, "09:15", "15:30",
        "Third largest private sector bank in India",
    ),
    # ── NSE Index Futures ────────────────────────────────────────────────────
    MarketSpec(
        "NIFTY50", "Nifty 50 Futures", "NSE", "IN", "INR", "₹",
        "futures", 22000.0, 0.18, 0.05, 50, 2, "09:15", "15:30",
        "India's benchmark index futures — lot size 50 units",
    ),
    MarketSpec(
        "BANKNIFTY", "Bank Nifty Futures", "NSE", "IN", "INR", "₹",
        "futures", 48000.0, 0.22, 0.05, 25, 2, "09:15", "15:30",
        "Banking sector index futures — lot size 25, high beta",
    ),
    MarketSpec(
        "FINNIFTY", "Fin Nifty Futures", "NSE", "IN", "INR", "₹",
        "futures", 21500.0, 0.20, 0.05, 40, 2, "09:15", "15:30",
        "Financial services index futures — lot size 40",
    ),
    MarketSpec(
        "MIDCPNIFTY", "Midcap Nifty Futures", "NSE", "IN", "INR", "₹",
        "futures", 10500.0, 0.25, 0.05, 75, 2, "09:15", "15:30",
        "Midcap 50 index futures — higher vol than large-cap",
    ),
    # ── MCX Commodities ──────────────────────────────────────────────────────
    MarketSpec(
        "GOLD", "Gold (MCX)", "MCX", "IN", "INR", "₹",
        "commodity", 72000.0, 0.15, 1.0, 1, 0, "09:00", "23:30",
        "MCX Gold futures — 1 kg lot, tracks COMEX + INR/USD",
    ),
    MarketSpec(
        "SILVER", "Silver (MCX)", "MCX", "IN", "INR", "₹",
        "commodity", 85000.0, 0.22, 1.0, 30, 0, "09:00", "23:30",
        "MCX Silver futures — 30 kg lot, industrial + safe haven",
    ),
    MarketSpec(
        "CRUDEOIL", "Crude Oil (MCX)", "MCX", "IN", "INR", "₹",
        "commodity", 6800.0, 0.35, 1.0, 100, 0, "09:00", "23:55",
        "MCX WTI Crude Oil futures — 100 barrels per lot",
    ),
    MarketSpec(
        "NATURALGAS", "Natural Gas (MCX)", "MCX", "IN", "INR", "₹",
        "commodity", 220.0, 0.50, 0.1, 1250, 1, "09:00", "23:55",
        "MCX Natural Gas futures — highest MCX volatility",
    ),
    MarketSpec(
        "COPPER", "Copper (MCX)", "MCX", "IN", "INR", "₹",
        "commodity", 780.0, 0.28, 0.05, 2500, 2, "09:00", "23:30",
        "MCX Copper futures — industrial metal, China-sensitive",
    ),
    # ── NSE Currency ─────────────────────────────────────────────────────────
    MarketSpec(
        "USDINR", "USD/INR Futures", "NSE", "IN", "INR", "₹",
        "currency", 83.50, 0.05, 0.0025, 1000, 4, "09:00", "17:00",
        "Most liquid INR pair — RBI intervenes to manage vol",
    ),
    MarketSpec(
        "EURINR", "EUR/INR Futures", "NSE", "IN", "INR", "₹",
        "currency", 90.20, 0.06, 0.0025, 1000, 4, "09:00", "17:00",
        "EUR/INR cross — ECB and RBI policy dependent",
    ),
    MarketSpec(
        "GBPINR", "GBP/INR Futures", "NSE", "IN", "INR", "₹",
        "currency", 105.80, 0.07, 0.0025, 1000, 4, "09:00", "17:00",
        "Sterling/Rupee — sensitive to BoE and RBI policy",
    ),
    MarketSpec(
        "JPYINR", "JPY/INR Futures", "NSE", "IN", "INR", "₹",
        "currency", 0.5580, 0.06, 0.0025, 1000, 4, "09:00", "17:00",
        "Yen/Rupee — carry trade implications",
    ),
    # ── BSE ──────────────────────────────────────────────────────────────────
    MarketSpec(
        "SENSEX", "SENSEX Futures", "BSE", "IN", "INR", "₹",
        "futures", 73000.0, 0.18, 1.0, 10, 0, "09:15", "15:30",
        "BSE SENSEX index futures — 30 blue-chip companies, lot 10",
    ),
    MarketSpec(
        "BSEFIN", "BSE Fin Services", "BSE", "IN", "INR", "₹",
        "futures", 21000.0, 0.20, 0.5, 20, 1, "09:15", "15:30",
        "BSE Financial Services sector index futures",
    ),
]
