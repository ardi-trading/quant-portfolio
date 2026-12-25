"""Build the noncommercial teaching snapshot from four source CSVs. See README."""
import csv
import json
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path


def read(path: Path, field: str) -> dict[str, Decimal]:
    data = {}
    with path.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            day = row.get("time") or row["observation_date"]
            if not "2017-01-01" <= day <= "2025-12-31" or date.fromisoformat(day).weekday() >= 5:
                continue
            if day in data:
                raise ValueError(f"Duplicate on {day}")
            if row[field] in ("", "."):
                continue
            value = Decimal(row[field])
            if not value.is_finite() or (field == "PriceUSD" and value <= 0):
                raise ValueError(f"Invalid observation on {day}")
            data[day] = value
    return data


def build(folder: Path) -> str:
    low, high = [read(folder / (key + ".csv"), key)
                 for key in ("RIFSPPNA2P2D30NB", "DCPN30")]
    btc, eth = [read(folder / name, "PriceUSD") for name in ("cmbtc.csv", "cmeth.csv")]
    days = sorted(low.keys() & high.keys() & btc.keys() & eth.keys())
    if len(days) < 1850:
        raise ValueError("Incomplete sample")
    rows = [[day, float(100 * (low[day] - high[day])),
             float(round(btc[day], 2)), float(round(eth[day], 2))] for day in days]
    return ("// Board of Governors via FRED, A2/P2 less AA, bp. Coin Metrics Inc. PriceUSD rounded to cents, BTC and ETH.\n"
            "// https://github.com/coinmetrics/data | https://creativecommons.org/licenses/by-nc/4.0/ | Noncommercial study\n"
            "const snapshot = " + json.dumps(rows, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    Path(__file__).with_name("docs").joinpath("observations.js").write_text(
        build(Path(sys.argv[1])), encoding="utf-8")

