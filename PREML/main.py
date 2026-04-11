import torch
from scripts.train import train


def test_cuda():
    print(f"CUDA available: {torch.cuda.is_available()}")
    if torch.cuda.is_available():
        print(f"Current device: {torch.cuda.current_device()}")
        print(f"Device name: {torch.cuda.get_device_name(0)}")


if __name__ == "__main__":
    # test_cuda()
    train()
