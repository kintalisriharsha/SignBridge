
import pandas as pd
import numpy as np

from pathlib import Path

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parents[2]

INPUT_PATH = (
    PROJECT_ROOT / "backend" / "data" / "raw" / "landmarks.csv"
)

OUTPUT_DIR = PROJECT_ROOT / "backend" / "data" / "processed"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

OUTPUT_PATH = OUTPUT_DIR / "normalized_landmarks.csv"


def normalize_hand(values):
    """
    Normalize 21 hand landmarks.

    1. Move wrist landmark to origin.
    2. Scale coordinates using maximum wrist-relative distance.
    """

    landmarks = np.array(values, dtype=float).reshape(21, 3)

    # Use wrist as origin
    landmarks = landmarks - landmarks[0]

    # Calculate hand scale using maximum 3D distance
    distances = np.linalg.norm(landmarks, axis=1)
    scale = np.max(distances)

    if scale < 1e-8:
        return np.zeros(63)

    landmarks = landmarks / scale

    return landmarks.flatten()


def main():

    print("Loading raw dataset...")

    df = pd.read_csv(INPUT_PATH)

    processed_rows = []

    for _, row in df.iterrows():

        # Preserve metadata and hand presence
        output_row = {
            "session_id": row["session_id"],
            "sample_id": row["sample_id"],
            "label": row["label"],
            "frame_index": row["frame_index"],
            "left_present": row["left_present"],
            "right_present": row["right_present"]
        }

        for side in ["left", "right"]:

            columns = [
                f"{side}_{axis}{i}"
                for i in range(21)
                for axis in ["x", "y", "z"]
            ]

            values = row[columns].to_numpy(dtype=float)

            if row[f"{side}_present"] == 1:
                normalized = normalize_hand(values)
            else:
                normalized = np.zeros(63)

            for i, value in enumerate(normalized):
                output_row[f"{side}_feature_{i}"] = value

        processed_rows.append(output_row)

    result = pd.DataFrame(processed_rows)

    result.to_csv(OUTPUT_PATH, index=False)

    print("\nNormalization completed!")
    print("Original rows:", len(df))
    print("Processed rows:", len(result))
    print("Output columns:", len(result.columns))
    print("Saved to:", OUTPUT_PATH)


if __name__ == "__main__":
    main()
