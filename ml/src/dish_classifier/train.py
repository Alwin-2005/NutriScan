"""
train.py
--------
Phase 4: Two-stage transfer-learning trainer for EfficientNet-B0 and MobileNetV3-Large.
- Stage 1: Freeze backbone, train classification head.
- Stage 2: Unfreeze backbone, fine-tune with CosineAnnealingLR + early stopping on val macro-F1.
- Saves best_model.pth, last_checkpoint.pth (resumable with --resume), and CSV/JSON logs.

Usage (with ml/.venv active):
    python src/dish_classifier/train.py --arch efficientnet_b0
    python src/dish_classifier/train.py --arch mobilenet_v3_large
    python src/dish_classifier/train.py --arch efficientnet_b0 --resume
"""

import argparse
import csv
import json
import random
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from sklearn.metrics import f1_score

ML_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_ROOT / "src"))

from dish_classifier.dataset import build_dataloaders
from dish_classifier.model import build_model, set_backbone_trainable

CONFIG_PATH = ML_ROOT / "configs" / "dish_training.json"
CKPT_ROOT = ML_ROOT / "artifacts" / "dish_classifier" / "checkpoints"
REPORT_ROOT = ML_ROOT / "artifacts" / "dish_classifier" / "reports"


def set_seed(seed: int):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def run_epoch(model, loader, criterion, optimizer, device, train: bool):
    model.train(train)
    total_loss = 0.0
    all_preds, all_targets = [], []

    with torch.set_grad_enabled(train):
        for images, labels in loader:
            images = images.to(device, non_blocking=True)
            labels = labels.to(device, non_blocking=True)

            if train:
                optimizer.zero_grad()

            logits = model(images)
            loss = criterion(logits, labels)

            if train:
                loss.backward()
                optimizer.step()

            total_loss += loss.item() * images.size(0)
            all_preds.extend(logits.argmax(dim=1).cpu().tolist())
            all_targets.extend(labels.cpu().tolist())

    avg_loss = total_loss / len(loader.dataset)
    acc = sum(p == t for p, t in zip(all_preds, all_targets)) / len(all_targets)
    macro_f1 = f1_score(all_targets, all_preds, average="macro")
    return avg_loss, acc, macro_f1


def main():
    parser = argparse.ArgumentParser(description="Train Khana 24-class dish classifier.")
    parser.add_argument("--arch", choices=["efficientnet_b0", "mobilenet_v3_large"], default="efficientnet_b0")
    parser.add_argument("--image-size", type=int, default=None)
    parser.add_argument("--batch-size", type=int, default=None)
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()

    # Bypass MIOpen JIT BatchNorm compilation on Windows (missing MSVC <type_traits>)
    torch.backends.cudnn.enabled = False

    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    image_size = args.image_size or cfg["image_size"]
    batch_size = args.batch_size or cfg["batch_size"]
    set_seed(cfg["seed"])

    run_name = f"{args.arch}_{image_size}"
    ckpt_dir = CKPT_ROOT / run_name
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    REPORT_ROOT.mkdir(parents=True, exist_ok=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("=" * 65)
    print(f"Training {run_name} on {device} ({torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU'})")
    print("=" * 65)

    train_loader, val_loader, _ = build_dataloaders(
        image_size=image_size,
        batch_size=batch_size,
        num_workers=cfg["num_workers"],
    )

    model = build_model(args.arch, num_classes=cfg["num_classes"], pretrained=True).to(device)
    criterion = nn.CrossEntropyLoss(label_smoothing=cfg["label_smoothing"])

    total_epochs = cfg["stage1_epochs"] + cfg["stage2_epochs"]
    start_epoch = 1
    best_val_f1 = 0.0
    history = []
    no_improve = 0
    patience = 4

    last_ckpt_path = ckpt_dir / "last_checkpoint.pth"
    best_ckpt_path = ckpt_dir / "best_model.pth"

    # Initialize Stage 1 optimizer (head only)
    set_backbone_trainable(model, trainable=False)
    optimizer = torch.optim.AdamW(
        filter(lambda p: p.requires_grad, model.parameters()),
        lr=cfg["stage1_lr"],
        weight_decay=1e-4,
    )
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=cfg["stage1_epochs"])

    if args.resume and last_ckpt_path.exists():
        ckpt = torch.load(last_ckpt_path, map_location=device, weights_only=False)
        model.load_state_dict(ckpt["model_state_dict"])
        start_epoch = ckpt["epoch"] + 1
        best_val_f1 = ckpt["best_val_f1"]
        history = ckpt["history"]
        if start_epoch > cfg["stage1_epochs"]:
            set_backbone_trainable(model, trainable=True)
            optimizer = torch.optim.AdamW(model.parameters(), lr=cfg["stage2_lr"], weight_decay=1e-4)
            scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=cfg["stage2_epochs"])
        optimizer.load_state_dict(ckpt["optimizer_state_dict"])
        scheduler.load_state_dict(ckpt["scheduler_state_dict"])
        print(f"Resumed from epoch {ckpt['epoch']} (best_val_f1={best_val_f1:.4f})")

    train_start = time.time()

    for epoch in range(start_epoch, total_epochs + 1):
        # Transition from Stage 1 (frozen) -> Stage 2 (unfrozen fine-tune)
        if epoch == cfg["stage1_epochs"] + 1:
            print("\n--- Entering Stage 2: Unfreezing backbone for fine-tuning ---")
            set_backbone_trainable(model, trainable=True)
            optimizer = torch.optim.AdamW(model.parameters(), lr=cfg["stage2_lr"], weight_decay=1e-4)
            scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=cfg["stage2_epochs"])
            no_improve = 0

        stage = 1 if epoch <= cfg["stage1_epochs"] else 2
        t0 = time.time()
        tr_loss, tr_acc, tr_f1 = run_epoch(model, train_loader, criterion, optimizer, device, train=True)
        va_loss, va_acc, va_f1 = run_epoch(model, val_loader, criterion, optimizer, device, train=False)
        scheduler.step()
        elapsed = time.time() - t0

        row = {
            "epoch": epoch,
            "stage": stage,
            "train_loss": round(tr_loss, 4),
            "train_acc": round(tr_acc, 4),
            "train_f1": round(tr_f1, 4),
            "val_loss": round(va_loss, 4),
            "val_acc": round(va_acc, 4),
            "val_f1": round(va_f1, 4),
            "seconds": round(elapsed, 1),
        }
        history.append(row)

        improved = ""
        if va_f1 > best_val_f1:
            best_val_f1 = va_f1
            no_improve = 0
            torch.save({
                "arch": args.arch,
                "image_size": image_size,
                "num_classes": cfg["num_classes"],
                "classes": sorted(cfg["classes"]),
                "epoch": epoch,
                "best_val_f1": best_val_f1,
                "model_state_dict": model.state_dict(),
            }, best_ckpt_path)
            improved = "  *BEST*"
        elif stage == 2:
            no_improve += 1

        torch.save({
            "epoch": epoch,
            "best_val_f1": best_val_f1,
            "model_state_dict": model.state_dict(),
            "optimizer_state_dict": optimizer.state_dict(),
            "scheduler_state_dict": scheduler.state_dict(),
            "history": history,
            "config": cfg,
        }, last_ckpt_path)

        print(
            f"Epoch {epoch:2d}/{total_epochs} [S{stage}] | "
            f"tr_loss={tr_loss:.4f} tr_acc={tr_acc*100:5.1f}% | "
            f"val_loss={va_loss:.4f} val_acc={va_acc*100:5.1f}% val_f1={va_f1:.4f} "
            f"({elapsed:.1f}s){improved}"
        )

        if stage == 2 and no_improve >= patience:
            print(f"\nEarly stopping triggered (no val_f1 improvement for {patience} epochs).")
            break

    total_time = time.time() - train_start
    hist_csv = REPORT_ROOT / f"{run_name}_history.csv"
    with open(hist_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(history[0].keys()))
        writer.writeheader()
        writer.writerows(history)

    summary = {
        "run_name": run_name,
        "arch": args.arch,
        "image_size": image_size,
        "best_val_f1": round(best_val_f1, 4),
        "best_val_acc": round(max(r["val_acc"] for r in history), 4),
        "epochs_completed": len(history),
        "total_minutes": round(total_time / 60.0, 2),
        "peak_vram_mb": round(torch.cuda.max_memory_allocated() / (1024 ** 2), 1) if torch.cuda.is_available() else 0,
        "best_checkpoint": str(best_ckpt_path),
    }
    summary_json = REPORT_ROOT / f"{run_name}_summary.json"
    summary_json.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print("\n" + "=" * 65)
    print(f"Finished {run_name} in {summary['total_minutes']} min | Best val_f1={best_val_f1:.4f}")
    print(f"Saved best model : {best_ckpt_path}")
    print(f"Saved history    : {hist_csv}")
    print("=" * 65)


if __name__ == "__main__":
    main()
