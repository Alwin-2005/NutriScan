"""
dataset.py
----------
PyTorch Dataset & DataLoader builders for the 24-class Khana subset.
Run directly to execute Phase 3 sanity checks (batch shape, speed, GPU overfit test).

Usage (with ml/.venv active):
    python src/dish_classifier/dataset.py
"""

import csv
import json
import time
from pathlib import Path
from PIL import Image
import torch
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms

ML_ROOT = Path(__file__).resolve().parents[2]
MANIFEST_CSV = ML_ROOT / "datasets" / "khana" / "manifests" / "khana_24_manifest.csv"
CONFIG_PATH = ML_ROOT / "configs" / "dish_training.json"

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def get_transforms(image_size: int = 224):
    """Return train and eval (val/test) torchvision transforms."""
    train_tfm = transforms.Compose([
        transforms.RandomResizedCrop(image_size, scale=(0.75, 1.0)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=10),
        transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    eval_tfm = transforms.Compose([
        transforms.Resize(int(image_size * 1.14)),
        transforms.CenterCrop(image_size),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])
    return train_tfm, eval_tfm


class KhanaDataset(Dataset):
    """Reads image paths and class indices from khana_24_manifest.csv for one split."""

    def __init__(self, manifest_csv: Path, split: str, transform=None):
        self.samples = []
        self.transform = transform
        with open(manifest_csv, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                if row["split"] == split:
                    self.samples.append((row["filepath"], int(row["class_idx"])))

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        fpath, label = self.samples[idx]
        with Image.open(fpath) as img:
            if img.mode in ("P", "RGBA", "LA"):
                img = img.convert("RGBA")
            img = img.convert("RGB")
            if self.transform:
                img = self.transform(img)
        return img, label


def build_dataloaders(
    image_size: int = 224,
    batch_size: int = 32,
    num_workers: int = 4,
):
    train_tfm, eval_tfm = get_transforms(image_size)
    train_ds = KhanaDataset(MANIFEST_CSV, "train", transform=train_tfm)
    val_ds = KhanaDataset(MANIFEST_CSV, "val", transform=eval_tfm)
    test_ds = KhanaDataset(MANIFEST_CSV, "test", transform=eval_tfm)

    common = {
        "batch_size": batch_size,
        "num_workers": num_workers,
        "pin_memory": torch.cuda.is_available(),
        "persistent_workers": num_workers > 0,
    }
    train_loader = DataLoader(train_ds, shuffle=True, **common)
    val_loader = DataLoader(val_ds, shuffle=False, **common)
    test_loader = DataLoader(test_ds, shuffle=False, **common)
    return train_loader, val_loader, test_loader


if __name__ == "__main__":
    import sys
    sys.path.insert(0, str(ML_ROOT / "src"))
    from dish_classifier.model import build_model

    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    train_loader, val_loader, test_loader = build_dataloaders(
        image_size=cfg["image_size"],
        batch_size=cfg["batch_size"],
        num_workers=cfg["num_workers"],
    )

    print(f"Train samples: {len(train_loader.dataset)} | Val: {len(val_loader.dataset)} | Test: {len(test_loader.dataset)}")
    t0 = time.time()
    images, labels = next(iter(train_loader))
    dt = time.time() - t0
    print(f"First batch shape: {tuple(images.shape)}, labels: {tuple(labels.shape)} (loaded in {dt:.2f}s)")
    print(f"Normalized range : min={images.min():.2f}, max={images.max():.2f}")

    # Quick overfit sanity check on 1 batch
    # Bypass MIOpen JIT BatchNorm compilation on Windows (missing MSVC <type_traits>)
    torch.backends.cudnn.enabled = False
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = build_model("efficientnet_b0", num_classes=cfg["num_classes"]).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)
    criterion = torch.nn.CrossEntropyLoss()

    bx, by = images.to(device), labels.to(device)
    model.train()
    for step in range(1, 26):
        optimizer.zero_grad()
        loss = criterion(model(bx), by)
        loss.backward()
        optimizer.step()
        if step in (1, 10, 25):
            acc = (model(bx).argmax(dim=1) == by).float().mean().item()
            print(f"  Overfit step {step:2d}/25 -> loss={loss.item():.4f}, batch_acc={acc * 100:.1f}%")

    if torch.cuda.is_available():
        print(f"Peak VRAM: {torch.cuda.max_memory_allocated() / (1024 ** 2):.1f} MB")
