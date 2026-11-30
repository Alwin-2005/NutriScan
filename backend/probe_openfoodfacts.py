"""
probe_openfoodfacts.py
----------------------
Step 2 utility: look up a barcode on the Open Food Facts API and
pretty-print the fields that NutriScan will actually use.

Usage (venv must be active):
    python probe_openfoodfacts.py 8901058000013
"""

import sys
import json
import requests

# ── Config ────────────────────────────────────────────────────────────────────
API_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
HEADERS = {
    "User-Agent": "NutriScan/0.1 (college-project)"
}
# Fields NutriScan cares about
NUTRIMENT_KEYS = [
    "energy-kcal_100g",
    "proteins_100g",
    "carbohydrates_100g",
    "sugars_100g",
    "fat_100g",
    "saturated-fat_100g",
    "sodium_100g",
    "fiber_100g",
]

# ── Helpers ───────────────────────────────────────────────────────────────────
def fetch_product(barcode: str) -> dict:
    """Call the API and return the parsed JSON."""
    url = API_URL.format(barcode=barcode)
    print(f"\n🔍  Fetching: {url}\n")
    response = requests.get(url, headers=HEADERS, timeout=10)
    if response.status_code == 404:
        return response.json()
    response.raise_for_status()          # crash loudly on other 4xx / 5xx
    return response.json()


def summarise(data: dict) -> None:
    """Print only the fields we care about, clearly."""
    status = data.get("status", 0)       # 1 = found, 0 = not found
    if status != 1:
        print("❌  Product NOT found on Open Food Facts.")
        print("    The barcode may be unregistered, or India-specific data is missing.")
        return

    p = data["product"]

    # ── Identity ──────────────────────────────────────────────────────────────
    print("=" * 60)
    print(f"  Product name : {p.get('product_name', '—')}")
    print(f"  Brand        : {p.get('brands', '—')}")
    print(f"  Quantity     : {p.get('quantity', '—')}")
    print(f"  Countries    : {p.get('countries', '—')}")
    print(f"  Nutri-Score  : {p.get('nutriscore_grade', '—').upper()}")
    print(f"  Nova group   : {p.get('nova_group', '—')}")   # processing level
    print("=" * 60)

    # ── Nutriments (per 100 g) ────────────────────────────────────────────────
    print("\n  Nutriments (per 100 g):")
    nutriments = p.get("nutriments", {})
    for key in NUTRIMENT_KEYS:
        value = nutriments.get(key, "MISSING")
        unit  = "kcal" if "kcal" in key else "g"
        label = key.replace("_100g", "").replace("-", " ").title()
        flag  = "⚠️ " if value == "MISSING" else "  "
        print(f"  {flag}{label:<22} {value} {unit if value != 'MISSING' else ''}")

    # ── Ingredients ───────────────────────────────────────────────────────────
    ingredients = p.get("ingredients_text", "MISSING")
    print(f"\n  Ingredients  : {ingredients[:200]}{'…' if len(str(ingredients)) > 200 else ''}")

    # ── Raw dump (optional) ───────────────────────────────────────────────────
    print("\n  Raw nutriments block (for reference):")
    print(json.dumps(nutriments, indent=4, ensure_ascii=False))


# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python probe_openfoodfacts.py <barcode>")
        print("Example: python probe_openfoodfacts.py 8901058000013")
        sys.exit(1)

    barcode = sys.argv[1].strip()
    data    = fetch_product(barcode)
    summarise(data)
