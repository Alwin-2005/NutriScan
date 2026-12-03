"""
inspect_khana.py
----------------
Phase 2 (A1) audit script: inspects the Khana dataset without modifying any images.
Reports class counts, min/max/avg images per class, file extensions, actual Pillow
formats, image dimensions, and any corrupted/unreadable files.

Usage (with ml/.venv active):
    python scripts/inspect_khana.py
    python scripts/inspect_khana.py --data-dir data/khana_with_extensions
"""

import argparse
import csv
from collections import Counter
from pathlib import Path
from PIL import Image, UnidentifiedImageError

ML_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW_CANDIDATES = [
    ML_ROOT / "datasets" / "khana" / "raw",
    ML_ROOT / "data" / "khana_with_extensions",
]
MANIFESTS_DIR = ML_ROOT / "datasets" / "khana" / "manifests"


def find_default_dataset() -> Path:
    for candidate in DEFAULT_RAW_CANDIDATES:
        if candidate.exists() and any(candidate.iterdir()):
            return candidate
    return DEFAULT_RAW_CANDIDATES[1]


def main():
    parser = argparse.ArgumentParser(description="Inspect Khana dataset.")
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=find_default_dataset(),
        help="Path to the Khana dataset root folder.",
    )
    args = parser.parse_args()
    data_dir = args.data_dir.resolve()

    if not data_dir.exists():
        print(f"ERROR: Dataset directory not found: {data_dir}")
        return

    MANIFESTS_DIR.mkdir(parents=True, exist_ok=True)

    # Check top-level non-directory files (e.g., taxonomy CSVs or split files)
    top_files = [p.name for p in data_dir.iterdir() if p.is_file()]
    class_dirs = sorted([p for p in data_dir.iterdir() if p.is_dir()], key=lambda p: p.name.lower())

    print("=" * 65)
    print(f"Inspecting Khana Dataset: {data_dir}")
    print("=" * 65)
    print(f"Top-level files  : {top_files if top_files else 'None'}")
    print(f"Class folders    : {len(class_dirs)}")

    ext_counts = Counter()
    format_counts = Counter()
    widths, heights = [], []
    class_rows = []
    corrupt_rows = []
    extensionless_count = 0
    total_files = 0

    for idx, cls_dir in enumerate(class_dirs, start=1):
        files = [p for p in cls_dir.rglob("*") if p.is_file()]
        valid_in_class = 0

        for fpath in files:
            total_files += 1
            ext = fpath.suffix.lower() or "<none>"
            ext_counts[ext] += 1
            if ext == "<none>":
                extensionless_count += 1

            try:
                with Image.open(fpath) as img:
                    img.verify()
                with Image.open(fpath) as img:
                    w, h = img.size
                    fmt = img.format or "UNKNOWN"
                format_counts[fmt] += 1
                widths.append(w)
                heights.append(h)
                valid_in_class += 1
            except (UnidentifiedImageError, OSError, ValueError) as exc:
                corrupt_rows.append({
                    "class_name": cls_dir.name,
                    "file_path": str(fpath),
                    "error": str(exc),
                })

        class_rows.append({
            "class_name": cls_dir.name,
            "total_files": len(files),
            "valid_images": valid_in_class,
            "corrupt_files": len(files) - valid_in_class,
        })

        if idx % 20 == 0 or idx == len(class_dirs):
            print(f"  Scanned {idx}/{len(class_dirs)} classes ({total_files} files)...")

    # Save CSV reports
    counts_csv = MANIFESTS_DIR / "khana_class_counts.csv"
    with open(counts_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["class_name", "total_files", "valid_images", "corrupt_files"])
        writer.writeheader()
        writer.writerows(class_rows)

    corrupt_csv = MANIFESTS_DIR / "khana_corrupt_files.csv"
    with open(corrupt_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["class_name", "file_path", "error"])
        writer.writeheader()
        writer.writerows(corrupt_rows)

    valid_counts = [r["valid_images"] for r in class_rows]
    print("\n" + "=" * 65)
    print(f"Total files scanned   : {total_files}")
    print(f"Total valid images    : {sum(valid_counts)}")
    print(f"Corrupt/unreadable    : {len(corrupt_rows)}")
    print(f"Extensionless files   : {extensionless_count}")
    if valid_counts:
        print(f"Min images / class    : {min(valid_counts)}")
        print(f"Max images / class    : {max(valid_counts)}")
        print(f"Avg images / class    : {sum(valid_counts) / len(valid_counts):.1f}")
    if widths and heights:
        print(f"Width range (px)      : {min(widths)} .. {max(widths)}")
        print(f"Height range (px)     : {min(heights)} .. {max(heights)}")
    print(f"File extensions       : {dict(ext_counts)}")
    print(f"Detected PIL formats  : {dict(format_counts)}")
    print("-" * 65)
    print(f"Saved class counts to : {counts_csv}")
    print(f"Saved corrupt log to  : {corrupt_csv}")
    print("=" * 65)


if __name__ == "__main__":
    main()
