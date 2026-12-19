"""Rebuild the browser's small MNIST classifier with PyTorch 2.5 (CPU).

Run python scripts/mnist-train.py /path/to/MNIST/raw public/demos/model.json
with uncompressed IDX training files. No test images or labels are read.
"""
import argparse
import json
from pathlib import Path

import torch
from torch import nn
from torch.nn import functional as F


def training_data(directory):
    images = (directory / "train-images-idx3-ubyte").read_bytes()
    labels = (directory / "train-labels-idx1-ubyte").read_bytes()
    x = torch.frombuffer(bytearray(images[16:]), dtype=torch.uint8).view(60000, 1, 28, 28)
    y = torch.frombuffer(bytearray(labels[8:]), dtype=torch.uint8)
    return x.float() / 255, y.long()


def augment(x):
    # Vary the pen's slant, orientation, size and position on the pad.
    affine = torch.empty(len(x), 2, 3).uniform_(-0.13, 0.13)
    affine[:, 0, 0] += 1
    affine[:, 1, 1] += 1
    affine[:, 0, 1] *= 2
    grid = F.affine_grid(affine, x.shape, align_corners=False)
    return F.grid_sample(x, grid, align_corners=False)


def train(x, y):
    network = nn.Sequential(
        nn.Conv2d(1, 12, 5), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(12, 24, 5), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Dropout(0.15), nn.Linear(24 * 4 * 4, 10),
    ).to(memory_format=torch.channels_last)
    optimizer = torch.optim.AdamW(network.parameters())
    epochs = 14
    batches = 250
    scheduler = torch.optim.lr_scheduler.OneCycleLR(
        optimizer, max_lr=0.006, epochs=epochs, steps_per_epoch=batches, pct_start=0.12
    )
    for epoch in range(epochs):
        correct = 0
        for batch in torch.randperm(len(x)).chunk(batches):
            logits = network(augment(x[batch]))
            loss = F.cross_entropy(logits, y[batch])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            scheduler.step()
            correct += (logits.argmax(1) == y[batch]).sum().item()
        print(f"Epoch {epoch+1}/{epochs}, augmented train accuracy {correct/len(y):.3%}", flush=True)
    return network


def export(network, destination):
    # Weights are flat in PyTorch order: output, input, row, column.
    def values(parameter):
        return [round(value, 6) for value in parameter.detach().flatten().tolist()]

    layers = [
        {"weights": values(layer.weight), "biases": values(layer.bias)}
        for layer in network if isinstance(layer, (nn.Conv2d, nn.Linear))
    ]
    destination.write_text(json.dumps({"layers": layers}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    torch.set_num_threads(6)
    torch.manual_seed(31415)
    export(train(*training_data(args.directory)), args.destination)
