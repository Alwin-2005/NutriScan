"""
evaluate.py
-----------
Phase 5: Evaluate the selected best dish classifier once on the untouched test set,
tune the uncertainty confidence threshold on the validation set only, and save
all evaluation reports + Matplotlib plots.

Usage (with ml/.venv active):
    python src/dish_classifier/evaluate.py
"""

import csv
import json
import sys
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import torch
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from torch.utils.data import DataLoader

ML_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_ROOT / "src"))

from dish_classifier.dataset import KhanaDataset, MANIFEST_CSV, get_transforms
from dish_classifier.model import build_model

CKPT_PATH = ML_ROOT / "artifacts" / "dish_classifier" / "checkpoints" / "efficientnet_b0_224" / "best_model.pth"
REPORT_DIR = ML_ROOT / "artifacts" / "dish_classifier" / "reports"


@torch.no_grad()
def collect_probs(model, loader, device):
    model.eval()
    all_probs, all_targets = [], []
    for images, labels in loader:
        logits = model(images.to(device, non_blocking=True))
        probs = torch.softmax(logits, dim=1).cpu().numpy()
        all_probs.append(probs)
        all_targets.extend(labels.numpy().tolist())
    return np.vstack(all_probs), np.array(all_targets)


def topk_acc(probs: np.ndarray, targets: np.ndarray, k: int) -> float:
    topk = np.argsort(probs, axis=1)[:, -k:]
    hits = [t in row for t, row in zip(targets, topk)]
    return float(np.mean(hits))


def compute_ece(probs: np.ndarray, targets: np.ndarray, n_bins: int = 10) -> float:
    confs = probs.max(axis=1)
    preds = probs.argmax(axis=1)
    correct = (preds == targets).astype(float)
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        mask = (confs > bins[i]) & (confs <= bins[i + 1])
        if mask.any():
            ece += (mask.sum() / len(targets)) * abs(correct[mask].mean() - confs[mask].mean())
    return float(ece)


def plot_training_curves(history_csv: Path, out_png: Path):
    if not history_csv.exists():
        return
    epochs, tr_loss, val_loss, tr_acc, val_acc = [], [], [], [], []
    with open(history_csv, "r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            epochs.append(int(r["epoch"]))
            tr_loss.append(float(r["train_loss"]))
            val_loss.append(float(r["val_loss"]))
            tr_acc.append(float(r["train_acc"]) * 100)
            val_acc.append(float(r["val_acc"]) * 100)

    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    axes[0].plot(epochs, tr_loss, label="Train Loss")
    axes[0].plot(epochs, val_loss, label="Val Loss")
    axes[0].set_title("Loss Curve")
    axes[0].set_xlabel("Epoch")
    axes[0].legend()

    axes[1].plot(epochs, tr_acc, label="Train Acc (%)")
    axes[1].plot(epochs, val_acc, label="Val Acc (%)")
    axes[1].set_title("Accuracy Curve")
    axes[1].set_xlabel("Epoch")
    axes[1].legend()

    plt.tight_layout()
    plt.savefig(out_png, dpi=150)
    plt.close()


def plot_confusion_matrix(cm: np.ndarray, classes: list, out_png: Path):
    fig, ax = plt.subplots(figsize=(12, 10))
    im = ax.imshow(cm, cmap="Greens")
    plt.colorbar(im, ax=ax, fraction=0.046)
    ax.set_xticks(range(len(classes)))
    ax.set_yticks(range(len(classes)))
    ax.set_xticklabels(classes, rotation=90, fontsize=8)
    ax.set_yticklabels(classes, fontsize=8)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("True")
    ax.set_title("Khana 24-Class Test Confusion Matrix")
    plt.tight_layout()
    plt.savefig(out_png, dpi=150)
    plt.close()


def main():
    torch.backends.cudnn.enabled = False
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    ckpt = torch.load(CKPT_PATH, map_location="cpu", weights_only=False)
    classes = ckpt["classes"]
    arch = ckpt["arch"]
    image_size = ckpt["image_size"]

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = build_model(arch, num_classes=len(classes), pretrained=False)
    model.load_state_dict(ckpt["model_state_dict"])
    model.to(device)

    _, eval_tfm = get_transforms(image_size)
    val_loader = DataLoader(KhanaDataset(MANIFEST_CSV, "val", eval_tfm), batch_size=64, shuffle=False, num_workers=4)
    test_loader = DataLoader(KhanaDataset(MANIFEST_CSV, "test", eval_tfm), batch_size=64, shuffle=False, num_workers=4)

    # 1. Tune uncertainty threshold on VALIDATION set only
    val_probs, val_targets = collect_probs(model, val_loader, device)
    val_confs = val_probs.max(axis=1)
    val_preds = val_probs.argmax(axis=1)
    chosen_threshold = 0.60
    for thr in [0.50, 0.55, 0.60, 0.65, 0.70, 0.75]:
        mask = val_confs >= thr
        if mask.any():
            acc_accepted = (val_preds[mask] == val_targets[mask]).mean()
            cov = mask.mean()
            if acc_accepted >= 0.96 and cov >= 0.80:
                chosen_threshold = thr
                break

    # 2. Evaluate ONCE on untouched TEST set
    test_probs, test_targets = collect_probs(model, test_loader, device)
    test_preds = test_probs.argmax(axis=1)
    test_confs = test_probs.max(axis=1)

    top1 = float((test_preds == test_targets).mean())
    top3 = topk_acc(test_probs, test_targets, 3)
    top5 = topk_acc(test_probs, test_targets, 5)
    macro_p = float(precision_score(test_targets, test_preds, average="macro"))
    macro_r = float(recall_score(test_targets, test_preds, average="macro"))
    macro_f1 = float(f1_score(test_targets, test_preds, average="macro"))
    weighted_f1 = float(f1_score(test_targets, test_preds, average="weighted"))
    ece = compute_ece(test_probs, test_targets)

    accepted_mask = test_confs >= chosen_threshold
    accepted_cov = float(accepted_mask.mean())
    accepted_acc = float((test_preds[accepted_mask] == test_targets[accepted_mask]).mean())

    # Per-class report CSV
    rep_dict = classification_report(test_targets, test_preds, target_names=classes, output_dict=True)
    per_class_csv = REPORT_DIR / "test_per_class_metrics.csv"
    with open(per_class_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["class_name", "precision", "recall", "f1", "support"])
        writer.writeheader()
        for c in classes:
            m = rep_dict[c]
            writer.writerow({
                "class_name": c,
                "precision": round(m["precision"], 4),
                "recall": round(m["recall"], 4),
                "f1": round(m["f1-score"], 4),
                "support": int(m["support"]),
            })

    # Confusion matrix & top confused pairs
    cm = confusion_matrix(test_targets, test_preds)
    pairs = []
    for i in range(len(classes)):
        for j in range(len(classes)):
            if i != j and cm[i, j] > 0:
                pairs.append((int(cm[i, j]), classes[i], classes[j]))
    pairs.sort(reverse=True)

    plot_confusion_matrix(cm, classes, REPORT_DIR / "test_confusion_matrix.png")
    plot_training_curves(REPORT_DIR / "efficientnet_b0_224_history.csv", REPORT_DIR / "training_curves.png")

    eval_summary = {
        "model": f"{arch}_{image_size}",
        "test_samples": int(len(test_targets)),
        "top1_accuracy": round(top1, 4),
        "top3_accuracy": round(top3, 4),
        "top5_accuracy": round(top5, 4),
        "macro_precision": round(macro_p, 4),
        "macro_recall": round(macro_r, 4),
        "macro_f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "ece": round(ece, 4),
        "uncertainty_threshold": chosen_threshold,
        "accepted_coverage": round(accepted_cov, 4),
        "accepted_accuracy": round(accepted_acc, 4),
        "top_confused_pairs": [{"count": cnt, "true": t, "pred": p} for cnt, t, p in pairs[:15]],
    }
    (REPORT_DIR / "test_evaluation_summary.json").write_text(
        json.dumps(eval_summary, indent=2), encoding="utf-8"
    )

    print("=" * 65)
    print(f"TEST EVALUATION ({arch}_{image_size}, n={len(test_targets)})")
    print("=" * 65)
    print(f"Top-1 Accuracy   : {top1 * 100:.2f}%")
    print(f"Top-3 Accuracy   : {top3 * 100:.2f}%")
    print(f"Top-5 Accuracy   : {top5 * 100:.2f}%")
    print(f"Macro Precision  : {macro_p:.4f}")
    print(f"Macro Recall     : {macro_r:.4f}")
    print(f"Macro F1         : {macro_f1:.4f}")
    print(f"Weighted F1      : {weighted_f1:.4f}")
    print(f"ECE (10 bins)    : {ece:.4f}")
    print(f"Threshold (val)  : {chosen_threshold:.2f} -> Accepted {accepted_cov*100:.1f}% at {accepted_acc*100:.2f}% acc")
    print("\nTop 10 Confused Class Pairs (True -> Predicted):")
    for cnt, t, p in pairs[:10]:
        print(f"  {cnt:3d}x  {t:<16} -> {p}")
    print("=" * 65)


if __name__ == "__main__":
    main()
