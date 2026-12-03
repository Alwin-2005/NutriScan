"""
prepare_data.py
---------------
Phase 8 (Workstream C): Fetch real labelled Indian product records from
in.openfoodfacts.org (with NOVA groups 1-4, nutriments, and ingredients_text),
deduplicate, inspect missingness & class distribution, and save clean CSVs.

Usage (with ml/.venv active):
    python src/nova_classifier/prepare_data.py
"""

import json
import time
from pathlib import Path
import pandas as pd
import requests

ML_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ML_ROOT / "datasets" / "nova" / "raw"
PROC_DIR = ML_ROOT / "datasets" / "nova" / "processed"

CGI_SEARCH_URL = "https://in.openfoodfacts.org/cgi/search.pl"
HEADERS = {"User-Agent": "NutriScan/0.1 (college-project)"}

FIELDS = (
    "code,product_name,nova_group,ingredients_text,additives_n,"
    "energy-kcal_100g,fat_100g,saturated-fat_100g,carbohydrates_100g,"
    "sugars_100g,proteins_100g,fiber_100g,sodium_100g"
)


def fetch_india_products(max_pages: int = 8, page_size: int = 100) -> list[dict]:
    records = []
    for page in range(1, max_pages + 1):
        params = {
            "search_simple": 1,
            "action": "process",
            "json": 1,
            "page_size": page_size,
            "page": page,
            "fields": FIELDS,
        }
        success = False
        for attempt in range(3):
            try:
                resp = requests.get(CGI_SEARCH_URL, params=params, headers=HEADERS, timeout=25)
                if resp.status_code == 503:
                    print(f"  Page {page} hit 503, retrying in 5s (attempt {attempt + 1}/3)...")
                    time.sleep(5)
                    continue
                resp.raise_for_status()
                products = resp.json().get("products", [])
                if not products:
                    return records
                records.extend(products)
                print(f"  Page {page}/{max_pages}: fetched {len(products)} (total raw={len(records)})")
                success = True
                break
            except requests.RequestException as exc:
                print(f"  Page {page} error: {exc}")
                break
        if not success:
            break
        time.sleep(2.5)
    return records


def main():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROC_DIR.mkdir(parents=True, exist_ok=True)

    print("Fetching Indian products from in.openfoodfacts.org...")
    all_raw = fetch_india_products(max_pages=12, page_size=100)

    raw_json_path = RAW_DIR / "off_india_nova_raw.json"
    raw_json_path.write_text(json.dumps(all_raw, indent=2, ensure_ascii=False), encoding="utf-8")

    rows = []
    seen_codes = set()
    seen_names = set()
    for p in all_raw:
        code = str(p.get("code") or "").strip()
        name = str(p.get("product_name") or "").strip()
        nova = p.get("nova_group")
        if not code or nova not in (1, 2, 3, 4):
            continue
        norm_name = name.lower()
        if code in seen_codes or (norm_name and norm_name in seen_names):
            continue
        seen_codes.add(code)
        if norm_name:
            seen_names.add(norm_name)

        nutr = p.get("nutriments", p)
        ingr = str(p.get("ingredients_text") or "").strip()
        rows.append({
            "nova_group": int(nova),
            "energy_kcal": nutr.get("energy-kcal_100g"),
            "fat": nutr.get("fat_100g"),
            "saturated_fat": nutr.get("saturated-fat_100g"),
            "carbohydrates": nutr.get("carbohydrates_100g"),
            "sugars": nutr.get("sugars_100g"),
            "proteins": nutr.get("proteins_100g"),
            "fiber": nutr.get("fiber_100g"),
            "sodium": nutr.get("sodium_100g"),
            "additives_n": p.get("additives_n"),
            "ingredient_count": len([x for x in ingr.split(",") if x.strip()]) if ingr else 0,
            "ingredients_text": ingr,
        })

    df = pd.DataFrame(rows)
    out_csv = PROC_DIR / "nova_dataset.csv"
    df.to_csv(out_csv, index=False, encoding="utf-8")

    print("\n" + "=" * 60)
    print("NOVA Dataset Preparation Summary")
    print("=" * 60)
    print(f"Total raw fetched             : {len(all_raw)}")
    print(f"Total unique NOVA-labelled    : {len(df)}")
    if df.empty:
        print("No labelled products fetched. Check network connection and retry.")
        return
    print("\nClass distribution (nova_group):")
    print(df["nova_group"].value_counts().sort_index())
    print("\nMissing values per column:")
    print(df.isna().sum())
    print(f"\nSaved clean dataset to: {out_csv}")
    print("=" * 60)


if __name__ == "__main__":
    main()
