"""
export_onnx.py
--------------
Phase 6: Export best EfficientNet-B0 checkpoint to ONNX, save class/preprocessing
metadata, and verify numerical equivalence + CPU latency against PyTorch.

Usage (with ml/.venv active):
    python src/dish_classifier/export_onnx.py
"""

import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import torch

ML_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_ROOT / "src"))

from dish_classifier.dataset import IMAGENET_MEAN, IMAGENET_STD
from dish_classifier.model import build_model

CKPT_PATH = ML_ROOT / "artifacts" / "dish_classifier" / "checkpoints" / "efficientnet_b0_224" / "best_model.pth"
EXPORT_DIR = ML_ROOT / "artifacts" / "dish_classifier" / "exports"


def main():
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    ckpt = torch.load(CKPT_PATH, map_location="cpu", weights_only=False)
    classes = ckpt["classes"]
    arch = ckpt["arch"]
    image_size = ckpt["image_size"]

    model = build_model(arch, num_classes=len(classes), pretrained=False)
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()

    onnx_path = EXPORT_DIR / "food_classifier.onnx"
    dummy_input = torch.randn(1, 3, image_size, image_size, dtype=torch.float32)

    torch.onnx.export(
        model,
        dummy_input,
        str(onnx_path),
        input_names=["image"],
        output_names=["logits"],
        dynamic_axes={"image": {0: "batch_size"}, "logits": {0: "batch_size"}},
        opset_version=17,
        dynamo=False,
    )

    onnx_model = onnx.load(str(onnx_path))
    onnx.checker.check_model(onnx_model)

    # Verify numerical match between PyTorch and ONNX Runtime on CPU
    with torch.no_grad():
        pt_out = model(dummy_input).numpy()

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    ort_out = session.run(["logits"], {"image": dummy_input.numpy()})[0]
    max_diff = float(np.max(np.abs(pt_out - ort_out)))

    # Benchmark CPU latency (20 runs)
    t0 = time.perf_counter()
    for _ in range(20):
        session.run(["logits"], {"image": dummy_input.numpy()})
    avg_ms = (time.perf_counter() - t0) / 20 * 1000.0

    # Save supporting metadata files
    shutil.copy2(CKPT_PATH, EXPORT_DIR / "best_model.pth")
    (EXPORT_DIR / "class_names.json").write_text(json.dumps(classes, indent=2), encoding="utf-8")
    (EXPORT_DIR / "preprocessing_config.json").write_text(
        json.dumps({
            "image_size": image_size,
            "resize_size": int(image_size * 1.14),
            "mean": IMAGENET_MEAN,
            "std": IMAGENET_STD,
            "uncertainty_threshold": 0.50,
        }, indent=2),
        encoding="utf-8",
    )
    size_mb = onnx_path.stat().st_size / (1024 * 1024)
    (EXPORT_DIR / "model_metadata.json").write_text(
        json.dumps({
            "arch": arch,
            "num_classes": len(classes),
            "best_val_f1": round(float(ckpt["best_val_f1"]), 4),
            "onnx_size_mb": round(size_mb, 2),
            "max_abs_diff_vs_pytorch": round(max_diff, 7),
            "cpu_latency_ms": round(avg_ms, 2),
        }, indent=2),
        encoding="utf-8",
    )

    print("=" * 60)
    print("ONNX Export & Verification Summary")
    print("=" * 60)
    print(f"ONNX file          : {onnx_path} ({size_mb:.2f} MB)")
    print(f"Output shape       : {ort_out.shape}")
    print(f"Max diff vs PyTorch: {max_diff:.2e}")
    print(f"CPU latency (avg)  : {avg_ms:.2f} ms / image")
    print("=" * 60)


if __name__ == "__main__":
    main()
