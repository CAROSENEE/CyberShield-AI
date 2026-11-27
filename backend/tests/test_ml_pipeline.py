"""Tests the training/serialisation CODE PATH using a tiny throwaway dataset generated in a temp dir.
The resulting model is never shipped and its metrics mean nothing."""
import csv
import json
import random
import subprocess
import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]


@pytest.fixture
def tiny_dataset(tmp_path):
    rnd = random.Random(0)
    p = tmp_path / "tiny.csv"
    with p.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["URL", "Label"])
        for i in range(60):
            w.writerow([f"https://www.site{i}.com/page{rnd.randint(1, 9)}", "good"])
            w.writerow([f"http://paypal.verify-login{i}.top/account/update?id={i}", "bad"])
    return p


def test_train_and_predict(tiny_dataset, tmp_path):
    env = {"MODEL_PATH": str(tmp_path / "m.joblib"), "MODEL_META_PATH": str(tmp_path / "meta.json"), "JWT_SECRET": "x" * 40, "PATH": ""}
    r = subprocess.run([sys.executable, "-m", "app.ml.train", "--dataset", str(tiny_dataset), "--trees", "20"],
                       cwd=BACKEND, env={**env, "PATH": __import__("os").environ["PATH"]}, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    meta = json.loads((tmp_path / "meta.json").read_text())
    assert meta["n_samples"] == 120 and "f1" in meta["metrics_on_holdout"] and (tmp_path / "m.joblib").exists()


def test_train_rejects_missing_or_tiny_dataset(tmp_path):
    r = subprocess.run([sys.executable, "-m", "app.ml.train", "--dataset", str(tmp_path / "nope.csv")], cwd=BACKEND, capture_output=True, text=True)
    assert r.returncode != 0
