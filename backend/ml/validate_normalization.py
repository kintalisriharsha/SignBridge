
import pandas as pd
import numpy as np

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_PATH = (
    PROJECT_ROOT
    / "backend"
    / "data"
    / "processed"
    / "normalized_landmarks.csv"
)

df = pd.read_csv(DATA_PATH)

for side in ["left", "right"]:

    columns = [
        f"{side}_feature_{i}"
        for i in range(63)
    ]

    valid = df[df[f"{side}_present"] == 1]

    features = valid[columns].to_numpy()

    print(f"\n{side.upper()} HAND")
    print("-------------------------")

    if len(features) == 0:
        print("No detections found.")
        continue

    points = features.reshape(-1, 21, 3)

    # Wrist is landmark 0
    wrist = points[:, 0, :]

    # Calculate distance of every landmark from wrist
    distances = np.linalg.norm(points, axis=2)

    print("Detected frames:", len(valid))
    print("Finite values:", np.isfinite(features).all())
    print(
        "Maximum wrist coordinate:",
        np.abs(wrist).max()
    )
    print(
        "Average maximum hand distance:",
        distances.max(axis=1).mean()
    )

print("\nValidation completed.")
