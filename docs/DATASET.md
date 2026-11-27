# Dataset guide

CyberShield AI does **not** ship a dataset or a pre-trained model, so no accuracy figure is claimed anywhere.
Until you train a model, the app runs in a labelled **heuristic mode**.

## Required format

A CSV with one URL column and one label column. Column names are auto-detected
(`url`/`urls`/`link` and `label`/`type`/`class`/`result`/`status`, case-insensitive); override with `--url-col` / `--label-col`.

| Label values treated as phishing | Label values treated as legitimate |
|---|---|
| `1`, `bad`, `phishing`, `phish`, `malicious`, `malware`, `defacement`, `true`, `yes` | `0`, `good`, `legitimate`, `legit`, `benign`, `safe`, `false`, `no` |

Rows with other labels are dropped (and counted in the training log). Duplicate URLs are removed.
At least 20 examples of each class are required.

## Where to get data

Check each source's licence and terms before use.

- **PhishTank** (phishtank.org): community-verified phishing URLs (phishing class).
- **OpenPhish** (openphish.com): phishing feed (phishing class).
- **Tranco list** (tranco-list.eu): ranked popular domains, useful for the legitimate class
  (prefix with `https://`; a domain-only list is a weak proxy for real legitimate URLs with paths).
- **Kaggle / UCI**: search for "phishing URL dataset" (many provide `URL` + `Label` columns).

Tip: mixing phishing URLs from one source with legitimate URLs from a very different source can teach the
model the *source* rather than the threat. Prefer legitimate URLs that include realistic paths and queries.

## Training

```bash
cd backend
python -m app.ml.train --dataset ../dataset/phishing_urls.csv
# optional: --max-rows 100000 --trees 300 --url-col URL --label-col Label
```

Outputs: `models/phishing_rf.joblib` and `models/model_meta.json` (sample counts, class balance, feature list,
feature importance and hold-out metrics, all computed from your data). Restart the backend to load the new model.

## Evaluation notes

- Metrics use a stratified 80/20 split of *your* dataset; real-world performance is usually lower.
- Random Forest probabilities are **not calibrated**. The UI labels confidence accordingly and the risk
  score is a model score, not a guaranteed probability of harm.
