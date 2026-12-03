"""
train.py
--------
Phase 8 (Workstream C): Train and compare NOVA processing-level classifiers
(Majority Baseline, Logistic Regression, Random Forest) on nova_dataset.csv.
Saves the best sklearn Pipeline + evaluation report.

Usage (with ml/.venv active):
    python src/nova_classifier/train.py
"""

import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ML_ROOT = Path(__file__).resolve().parents[2]
DATA_CSV = ML_ROOT / "datasets" / "nova" / "processed" / "nova_dataset.csv"
MODEL_DIR = ML_ROOT / "artifacts" / "nova_classifier" / "models"
REPORT_DIR = ML_ROOT / "artifacts" / "nova_classifier" / "reports"

NUMERIC_COLS = [
    "energy_kcal",
    "fat",
    "saturated_fat",
    "carbohydrates",
    "sugars",
    "proteins",
    "fiber",
    "sodium",
    "additives_n",
    "ingredient_count",
]
TEXT_COL = "ingredients_text"
SEED = 42


def build_preprocessor():
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    text_pipe = TfidfVectorizer(max_features=150, ngram_range=(1, 2))
    return ColumnTransformer([
        ("num", num_pipe, NUMERIC_COLS),
        ("txt", text_pipe, TEXT_COL),
    ])


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(DATA_CSV)
    df[TEXT_COL] = df[TEXT_COL].fillna("")

    class_counts = df["nova_group"].value_counts().sort_index().to_dict()
    small_classes = [k for k, v in class_counts.items() if v < 15]

    X = df[NUMERIC_COLS + [TEXT_COL]]
    y = df["nova_group"].astype(int)

    # Stratified split when every class has >= 4 samples; otherwise handle safely
    min_count = min(class_counts.values())
    strat = y if min_count >= 4 else None
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=SEED, stratify=strat
    )

    candidates = {
        "majority_baseline": DummyClassifier(strategy="most_frequent"),
        "logistic_regression": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=SEED),
        "random_forest": RandomForestClassifier(n_estimators=200, class_weight="balanced", random_state=SEED),
    }

    results = {}
    best_name = None
    best_f1 = -1.0
    best_pipe = None

    print("=" * 65)
    print(f"NOVA Classifier Training (train={len(X_train)}, test={len(X_test)})")
    print(f"Class counts (full): {class_counts}")
    if small_classes:
        print(f"WARNING: Small sample count (<15) for NOVA classes: {small_classes}")
    print("=" * 65)

    for name, clf in candidates.items():
        pipe = Pipeline([
            ("prep", build_preprocessor()),
            ("clf", clf),
        ])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)

        acc = float(accuracy_score(y_test, preds))
        macro_p = float(precision_score(y_test, preds, average="macro", zero_division=0))
        macro_r = float(recall_score(y_test, preds, average="macro", zero_division=0))
        macro_f1 = float(f1_score(y_test, preds, average="macro", zero_division=0))
        weighted_f1 = float(f1_score(y_test, preds, average="weighted", zero_division=0))

        results[name] = {
            "accuracy": round(acc, 4),
            "macro_precision": round(macro_p, 4),
            "macro_recall": round(macro_r, 4),
            "macro_f1": round(macro_f1, 4),
            "weighted_f1": round(weighted_f1, 4),
        }
        print(
            f"{name:<22} | acc={acc*100:5.1f}% | macro_f1={macro_f1:.4f} | weighted_f1={weighted_f1:.4f}"
        )

        if name != "majority_baseline" and macro_f1 > best_f1:
            best_f1 = macro_f1
            best_name = name
            best_pipe = pipe

    best_preds = best_pipe.predict(X_test)
    cm = confusion_matrix(y_test, best_preds, labels=[1, 2, 3, 4]).tolist()
    cls_rep = classification_report(y_test, best_preds, zero_division=0, output_dict=True)

    model_path = MODEL_DIR / "nova_classifier.joblib"
    joblib.dump(best_pipe, model_path)

    report = {
        "best_model": best_name,
        "dataset_size": int(len(df)),
        "class_counts": {str(k): int(v) for k, v in class_counts.items()},
        "small_sample_warning_classes": small_classes,
        "model_comparison": results,
        "best_model_confusion_matrix_labels_1_to_4": cm,
        "best_model_classification_report": cls_rep,
    }
    report_path = REPORT_DIR / "nova_evaluation_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print("-" * 65)
    print(f"Selected model : {best_name} (macro_f1={best_f1:.4f})")
    print(f"Saved pipeline : {model_path}")
    print(f"Saved report   : {report_path}")
    print("=" * 65)


if __name__ == "__main__":
    main()
