"""Train the Random Forest phishing URL classifier.

Usage (from backend/):
    python -m app.ml.train --dataset ../dataset/phishing_urls.csv

The CSV needs a URL column and a label column (see docs/DATASET.md). All metrics are
computed on a held-out test split and written to models/model_meta.json - nothing is
hard-coded or estimated.
"""
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

from app.core.config import get_settings
from app.ml.features import FEATURE_NAMES, extract_features, features_vector

PHISH = {"1", "bad", "phishing", "phish", "malicious", "malware", "defacement", "true", "yes"}
LEGIT = {"0", "good", "legitimate", "legit", "benign", "safe", "false", "no"}


def load_dataset(path: Path, url_col: str | None, label_col: str | None, max_rows: int | None):
    df = pd.read_csv(path)
    cols = {c.lower(): c for c in df.columns}
    url_col = url_col or next((cols[c] for c in ("url", "urls", "link") if c in cols), None)
    label_col = label_col or next((cols[c] for c in ("label", "type", "class", "result", "status") if c in cols), None)
    if not url_col or not label_col:
        sys.exit(f"Could not find URL/label columns in {list(df.columns)}. Use --url-col / --label-col.")
    df = df[[url_col, label_col]].dropna().drop_duplicates(subset=url_col)
    labels = df[label_col].astype(str).str.strip().str.lower()
    keep = labels.isin(PHISH | LEGIT)
    dropped = int((~keep).sum())
    df, labels = df[keep], labels[keep]
    y = labels.isin(PHISH).astype(int)
    if dropped:
        print(f"Dropped {dropped} rows with unrecognised labels.")
    if max_rows and len(df) > max_rows:
        idx = df.sample(max_rows, random_state=42).index
        df, y = df.loc[idx], y.loc[idx]
    return df[url_col].astype(str).tolist(), y.tolist()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dataset", required=True, type=Path)
    ap.add_argument("--url-col")
    ap.add_argument("--label-col")
    ap.add_argument("--max-rows", type=int, default=None)
    ap.add_argument("--trees", type=int, default=200)
    args = ap.parse_args()

    if not args.dataset.exists():
        sys.exit(f"Dataset not found: {args.dataset}. See docs/DATASET.md.")
    urls, y = load_dataset(args.dataset, args.url_col, args.label_col, args.max_rows)
    if len(set(y)) < 2 or min(y.count(0), y.count(1)) < 20:
        sys.exit("Need at least 20 examples of each class (phishing and legitimate) to train.")

    print(f"Extracting features from {len(urls)} URLs (string analysis only, no network)...")
    X = pd.DataFrame([features_vector(extract_features(u)) for u in urls], columns=FEATURE_NAMES)
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

    clf = RandomForestClassifier(n_estimators=args.trees, n_jobs=-1, random_state=42, class_weight="balanced")
    clf.fit(X_tr, y_tr)
    pred, proba = clf.predict(X_te), clf.predict_proba(X_te)[:, 1]
    tn, fp, fn, tp = confusion_matrix(y_te, pred, labels=[0, 1]).ravel()
    meta = {
        "model": "RandomForestClassifier",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_file": args.dataset.name,
        "n_samples": len(urls),
        "n_train": len(y_tr),
        "n_test": len(y_te),
        "class_counts": {"legitimate": y.count(0), "phishing": y.count(1)},
        "features": FEATURE_NAMES,
        "metrics_on_holdout": {
            "accuracy": round(accuracy_score(y_te, pred), 4),
            "precision": round(precision_score(y_te, pred, zero_division=0), 4),
            "recall": round(recall_score(y_te, pred, zero_division=0), 4),
            "f1": round(f1_score(y_te, pred, zero_division=0), 4),
            "roc_auc": round(roc_auc_score(y_te, proba), 4),
            "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        },
        "feature_importance": {n: round(float(v), 4) for n, v in sorted(zip(FEATURE_NAMES, clf.feature_importances_), key=lambda t: -t[1])},
        "note": "Probabilities are NOT calibrated. Metrics reflect this dataset only and may not generalise.",
    }
    s = get_settings()
    s.model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(clf, s.model_path)
    s.model_meta_path.write_text(json.dumps(meta, indent=2))
    print(json.dumps(meta["metrics_on_holdout"], indent=2))
    print(f"Saved model -> {s.model_path}\nSaved metadata -> {s.model_meta_path}")


if __name__ == "__main__":
    main()
