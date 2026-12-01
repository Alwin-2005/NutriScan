"""
check_coverage.py
-----------------
Step 2 utility: check how well Open Food Facts covers your real snack packets.
Saves detailed results to coverage_report.csv and prints a summary table.

Usage (with backend/venv active):
    python check_coverage.py
"""

import csv
import time
import requests

# ── 1. Paste your snack barcodes here (keep them as strings) ─────────────────
BARCODES = [
    "3017620422003",   # Example: Nutella (replace/add your own snack packets below)
    "8906010500016",
    "8906010500023",
    "8901058000290",
    "8901030535895",
    
       # Example: Balaji Simply Salted
]

API_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
HEADERS = {"User-Agent": "NutriScan/0.1 (college-project)"}
DELAY_SECONDS = 0.7  # polite pause between API requests
OUTPUT_CSV = "coverage_report.csv"


def check_barcode(barcode: str) -> dict:
    """Fetch one barcode from Open Food Facts and extract coverage flags."""
    url = API_URL.format(barcode=barcode.strip())
    row = {
        "barcode": barcode.strip(),
        "found": False,
        "product_name": "",
        "energy_kcal": False,
        "proteins": False,
        "carbohydrates": False,
        "sugars": False,
        "fat": False,
        "saturated_fat": False,
        "fiber": False,
        "sodium_or_salt": False,
        "core_complete": False,
        "has_ingredients": False,
        "additives_n": "",
        "nova_group": "",
        "error": "",
    }

    try:
        resp = requests.get(url, headers=HEADERS, timeout=10)
        if resp.status_code == 404:
            return row
        resp.raise_for_status()
        data = resp.json()
    except requests.RequestException as exc:
        row["error"] = str(exc)
        return row

    if data.get("status") != 1 or "product" not in data:
        return row

    p = data["product"]
    nutriments = p.get("nutriments", {})

    row["found"] = True
    row["product_name"] = (p.get("product_name") or "").strip()

    row["energy_kcal"] = nutriments.get("energy-kcal_100g") is not None
    row["proteins"] = nutriments.get("proteins_100g") is not None
    row["carbohydrates"] = nutriments.get("carbohydrates_100g") is not None
    row["sugars"] = nutriments.get("sugars_100g") is not None
    row["fat"] = nutriments.get("fat_100g") is not None
    row["saturated_fat"] = nutriments.get("saturated-fat_100g") is not None
    row["fiber"] = nutriments.get("fiber_100g") is not None
    row["sodium_or_salt"] = (
        nutriments.get("sodium_100g") is not None
        or nutriments.get("salt_100g") is not None
    )

    row["core_complete"] = all([
        row["energy_kcal"],
        row["proteins"],
        row["carbohydrates"],
        row["sugars"],
        row["fat"],
        row["saturated_fat"],
        row["fiber"],
        row["sodium_or_salt"],
    ])

    row["has_ingredients"] = bool((p.get("ingredients_text") or "").strip())
    row["additives_n"] = p.get("additives_n") if p.get("additives_n") is not None else ""
    row["nova_group"] = p.get("nova_group") if p.get("nova_group") is not None else ""
    return row


def main():
    if not BARCODES:
        print("BARCODES list is empty. Add at least one barcode in check_coverage.py.")
        return

    results = []
    for i, code in enumerate(BARCODES):
        print(f"[{i + 1}/{len(BARCODES)}] Checking {code}...")
        results.append(check_barcode(code))
        if i < len(BARCODES) - 1:
            time.sleep(DELAY_SECONDS)

    # Save to CSV
    fieldnames = list(results[0].keys())
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(results)

    # Print summary table
    print("\n" + "=" * 82)
    print(f"{'Barcode':<15} {'Found':<6} {'Core8':<6} {'Ingr':<5} {'AddN':<5} {'NOVA':<5} {'Product Name'}")
    print("-" * 82)
    for r in results:
        found_str = "YES" if r["found"] else "NO"
        core_str = "YES" if r["core_complete"] else ("NO" if r["found"] else "-")
        ingr_str = "YES" if r["has_ingredients"] else ("NO" if r["found"] else "-")
        add_str = str(r["additives_n"]) if r["additives_n"] != "" else "-"
        nova_str = str(r["nova_group"]) if r["nova_group"] != "" else "-"
        name_str = r["product_name"][:28] if r["product_name"] else (r["error"][:28] or "—")
        print(f"{r['barcode']:<15} {found_str:<6} {core_str:<6} {ingr_str:<5} {add_str:<5} {nova_str:<5} {name_str}")
    print("=" * 82)

    total = len(results)
    found_count = sum(1 for r in results if r["found"])
    core_count = sum(1 for r in results if r["core_complete"])
    nova_count = sum(1 for r in results if r["nova_group"] != "")

    print(f"\nSaved full report to {OUTPUT_CSV}")
    print(f"Found on OFF           : {found_count}/{total} ({found_count / total * 100:.1f}%)")
    print(f"Complete core nutrition: {core_count}/{total} ({core_count / total * 100:.1f}%)")
    print(f"Has NOVA group         : {nova_count}/{total} ({nova_count / total * 100:.1f}%)")


if __name__ == "__main__":
    main()
