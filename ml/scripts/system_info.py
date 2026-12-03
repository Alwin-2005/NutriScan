"""
system_info.py
--------------
Phase 1 verification script:
1. Reports Python, PyTorch, torchvision, and GPU device details.
2. Runs a real forward + loss + backward + optimizer.step() test on the GPU.
3. Verifies torchvision + Pillow image transforms work.

Usage (with ml/.venv active):
    python scripts/system_info.py
"""

import platform
import sys
import torch
import torch.nn as nn
import torchvision
from torchvision import transforms
from PIL import Image


def main():
    print("=" * 60)
    print("NutriScan ML Environment & GPU Training Test")
    print("=" * 60)
    print(f"OS          : {platform.platform()}")
    print(f"Python      : {sys.version.split()[0]}")
    print(f"PyTorch     : {torch.__version__}")
    print(f"torchvision : {torchvision.__version__}")
    print(f"GPU avail   : {torch.cuda.is_available()}")

    if not torch.cuda.is_available():
        print("\nFAIL: torch.cuda.is_available() is False. GPU not detected.")
        sys.exit(1)

    device = torch.device("cuda:0")
    print(f"Device      : {torch.cuda.get_device_name(0)}")
    props = torch.cuda.get_device_properties(0)
    print(f"VRAM        : {props.total_memory / (1024 ** 3):.2f} GB")

    # 1. Verify Pillow + torchvision image transform
    dummy_img = Image.new("RGB", (256, 256), color=(120, 180, 90))
    tfm = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])
    img_tensor = tfm(dummy_img).unsqueeze(0).to(device)
    print(f"\nImage tensor on GPU: {tuple(img_tensor.shape)}, dtype={img_tensor.dtype}")

    # 2. Small CNN model + forward + loss + backward + optimizer step
    model = nn.Sequential(
        nn.Conv2d(3, 16, kernel_size=3, padding=1),
        nn.ReLU(),
        nn.AdaptiveAvgPool2d((1, 1)),
        nn.Flatten(),
        nn.Linear(16, 5),
    ).to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)

    batch_x = torch.randn(4, 3, 224, 224, device=device)
    batch_y = torch.tensor([0, 1, 2, 3], device=device)

    optimizer.zero_grad()
    logits = model(batch_x)
    loss = criterion(logits, batch_y)
    loss.backward()
    optimizer.step()
    torch.cuda.synchronize()

    print(f"Forward + Backward + Optimizer step PASSED! Loss={loss.item():.4f}")
    print(f"Peak GPU memory allocated: {torch.cuda.max_memory_allocated() / (1024 ** 2):.2f} MB")
    print("=" * 60)


if __name__ == "__main__":
    main()
