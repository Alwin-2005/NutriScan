"""
prepare_khana.py
----------------
Phase 2 (A3/A5) preparation script:
1. Filters to the 24 selected classes in ml/configs/dish_training.json.
2. Computes SHA-256 hashes to remove exact duplicates (preventing train/val/test leakage).
3. Optionally caps max images per class (default: 1200) for balanced, fast training.
4. Creates a reproducible stratified 70% train / 15% val / 15% test manifest CSV.

Usage (with ml/.venv active):
    python scripts/prepare_khana.py
"""

import argparse
import csv
import hashlib
import json
import random
from pathlib import Path
from sklearn.model_selection import train_test_split

ML_ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = ML_ROOT / "configs" / "dish_training.json"
DEFAULT_DATA_DIR = ML_ROOT / "data" / "khana_with_extensions"
MANIFESTS_DIR = ML_ROOT / "datasets" / "khana" / "manifests"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description="Deduplicate and split 24 Khana classes.")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR)
    parser.add_argument("--max-per-class", type=int, default=1200)
    args = parser.parse_args()

    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    classes = sorted(cfg["classes"])
    seed = cfg["seed"]
    rng = random.Random(seed)

    MANIFESTS_DIR.mkdir(parents=True, exist_ok=True)

    seen_hashes = {}
    duplicates = []
    per_class_items = {}

    for cls_idx, cls_name in enumerate(classes):
        cls_dir = args.data_dir / cls_name
        if not cls_dir.exists():
            print(f"WARNING: Missing class folder: {cls_dir}")
            continue

        files = sorted([p for p in cls_dir.iterdir() if p.is_file()])
        unique_items = []
        for fpath in files:
            digest = sha256_file(fpath)
            if digest in seen_hashes:
                duplicates.append({
                    "duplicate_path": str(fpath),
                    "original_path": seen_hashes[digest],
                    "class_name": cls_name,
                })
                continue
            seen_hashes[digest] = str(fpath)
            unique_items.append({
                "filepath": str(fpath),
                "class_name": cls_name,
                "class_idx": cls_idx,
                "sha256": digest,
            })

        if len(unique_items) > args.max_per_class:
            rng.shuffle(unique_items)
            unique_items = unique_items[: args.max_per_class]

        per_class_items[cls_name] = unique_items

    # Flatten and create stratified 70 / 15 / 15 split
    all_items = [item for items in per_class_items.values() for item in items]
    labels = [item["class_idx"] for item in all_items]

    train_items, temp_items, _, temp_labels = train_test_split(
        all_items, labels, test_size=0.30, random_state=seed, stratify=labels
    )
    val_items, test_items = train_test_split(
        temp_items, test_size=0.50, random_state=seed, stratify=temp_labels
    )

    for item in train_items:
        item["split"] = "train"
    for item in val_items:
        item["split"] = "val"
    for item in test_items:
        item["split"] = "test"

    manifest_rows = train_items + val_items + test_items

    manifest_csv = MANIFESTS_DIR / "khana_24_manifest.csv"
    with open(manifest_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f, fieldnames=["filepath", "class_name", "class_idx", "split", "sha256"]
        )
        writer.writeheader()
        writer.writerows(manifest_rows)

    dup_csv = MANIFESTS_DIR / "khana_24_duplicates.csv"
    with open(dup_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["duplicate_path", "original_path", "class_name"])
        writer.writeheader()
        writer.writerows(duplicates)

    print("=" * 60)
    print("Khana 24-Class Preparation Summary")
    print("=" * 60)
    print(f"Selected classes   : {len(classes)}")
    print(f"Exact dupes removed: {len(duplicates)}")
    print(f"Total kept images  : {len(manifest_rows)}")
    print(f"  Train (70%)      : {len(train_items)}")
    print(f"  Val   (15%)      : {len(val_items)}")
    print(f"  Test  (15%)      : {len(test_items)}")
    print(f"Saved manifest     : {manifest_csv}")
    print(f"Saved duplicates   : {dup_csv}")
    print("=" * 60)


if __name__ == "__main__":
    main()
