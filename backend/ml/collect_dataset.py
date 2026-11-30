
import cv2
import mediapipe as mp
import csv
import time

from pathlib import Path
from datetime import datetime

from backend.ml.sign_config import SIGN_CONFIG


# ============================================================
# 1. PROJECT CONFIGURATION
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

MODEL_PATH = PROJECT_ROOT / "backend" / "models" / "hand_landmarker.task"
DATA_DIR = PROJECT_ROOT / "backend" / "data" / "raw"
CSV_PATH = DATA_DIR / "landmarks.csv"

DATA_DIR.mkdir(parents=True, exist_ok=True)

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Hand model not found: {MODEL_PATH}")


KEY_TO_LABEL = {
    key: label
    for key, label in zip(
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
        SIGN_CONFIG.keys()
    )
}

FEATURE_COUNT = 126

WINDOW_NAME = "SignBridge - Dataset Collector"


# ============================================================
# 2. CSV CONFIGURATION
# ============================================================

header = [
    "session_id",
    "sample_id",
    "label",
    "frame_index",
    "left_present",
    "right_present"
]

for side in ["left", "right"]:
    for i in range(21):
        for axis in ["x", "y", "z"]:
            header.append(f"{side}_{axis}{i}")


if not CSV_PATH.exists() or CSV_PATH.stat().st_size == 0:
    with open(CSV_PATH, "w", newline="") as file:
        csv.writer(file).writerow(header)


# ============================================================
# 3. MEDIAPIPE CONFIGURATION
# ============================================================

BaseOptions = mp.tasks.BaseOptions

HandLandmarker = mp.tasks.vision.HandLandmarker

HandLandmarkerOptions = (
    mp.tasks.vision.HandLandmarkerOptions
)

VisionRunningMode = mp.tasks.vision.RunningMode


options = HandLandmarkerOptions(
    base_options=BaseOptions(
        model_asset_path=str(MODEL_PATH)
    ),

    running_mode=VisionRunningMode.VIDEO,

    num_hands=2,

    min_hand_detection_confidence=0.6,
    min_hand_presence_confidence=0.6,
    min_tracking_confidence=0.6
)


# ============================================================
# 4. DRAW HAND LANDMARKS
# ============================================================

HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17)
]


def draw_landmarks(frame, hand_landmarks, handedness):
    height, width, _ = frame.shape

    side = handedness[0].category_name.upper()

    points = []

    for landmark in hand_landmarks:
        x = int(landmark.x * width)
        y = int(landmark.y * height)

        points.append((x, y))

    # Draw connections
    for start, end in HAND_CONNECTIONS:
        cv2.line(
            frame,
            points[start],
            points[end],
            (0, 255, 0),
            2
        )

    # Draw landmark points
    for point in points:
        cv2.circle(
            frame,
            point,
            4,
            (0, 0, 255),
            -1
        )

    wrist_x, wrist_y = points[0]

    cv2.putText(
        frame,
        side,
        (wrist_x, wrist_y - 15),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.6,
        (255, 255, 0),
        2
    )


# ============================================================
# 5. CAMERA INITIALISATION
# ============================================================

# DirectShow is generally useful for webcam access on Windows.
cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if not cap.isOpened():
    cap.release()
    cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Error: Cannot access webcam.")
    raise SystemExit

cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

cv2.namedWindow(WINDOW_NAME, cv2.WINDOW_NORMAL)
cv2.resizeWindow(WINDOW_NAME, 1100, 700)


# ============================================================
# 6. RECORDING STATE
# ============================================================

session_id = datetime.now().strftime("%Y%m%d_%H%M%S")

start_time = time.monotonic()
last_timestamp = 0

recording = False
record_end = 0

current_label = None
sample_id = None

frame_index = 0


# ============================================================
# 7. START COLLECTOR
# ============================================================

print("\n======================================")
print("       SIGNBRIDGE DATA COLLECTOR")
print("======================================")

print("Press 1-9 or 0 to select a sign.")
print("Recording duration is configured per sign.")
print("Press Q to quit.")

print("\nAvailable signs:")

for key, label in KEY_TO_LABEL.items():
    print(f"{key} : {label}")

print("\nStarting webcam...")


# ============================================================
# 8. MAIN COLLECTION LOOP
# ============================================================

try:

    with open(CSV_PATH, "a", newline="") as file:

        writer = csv.writer(file)

        with HandLandmarker.create_from_options(options) as landmarker:

            while True:

                success, frame = cap.read()

                if not success:
                    print("Could not read webcam frame.")
                    break

                # ------------------------------------------------
                # A. ORIGINAL FRAME FOR MEDIAPIPE
                # ------------------------------------------------

                rgb = cv2.cvtColor(
                    frame,
                    cv2.COLOR_BGR2RGB
                )

                mp_image = mp.Image(
                    image_format=mp.ImageFormat.SRGB,
                    data=rgb
                )

                timestamp = int(
                    (time.monotonic() - start_time) * 1000
                )

                timestamp = max(
                    timestamp,
                    last_timestamp + 1
                )

                last_timestamp = timestamp

                result = landmarker.detect_for_video(
                    mp_image,
                    timestamp
                )

                # ------------------------------------------------
                # B. EXTRACT HAND LANDMARKS
                # ------------------------------------------------

                features = [0.0] * FEATURE_COUNT

                left_present = 0
                right_present = 0

                for hand, handedness in zip(
                    result.hand_landmarks,
                    result.handedness
                ):

                    side = (
                        handedness[0].category_name.lower()
                    )

                    if side not in ["left", "right"]:
                        continue

                    values = []

                    for point in hand:
                        values.extend([
                            point.x,
                            point.y,
                            point.z
                        ])

                    if side == "left":
                        features[0:63] = values
                        left_present = 1

                    else:
                        features[63:126] = values
                        right_present = 1

                    # Draw landmarks on the original frame.
                    draw_landmarks(
                        frame,
                        hand,
                        handedness
                    )

                # ------------------------------------------------
                # C. DISPLAY FRAME
                # ------------------------------------------------

                display_frame = cv2.flip(frame, 1)

                y = 30

                for key_name, label in KEY_TO_LABEL.items():

                    cv2.putText(
                        display_frame,
                        f"{key_name}: {label}",
                        (20, y),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.5,
                        (255, 255, 255),
                        1
                    )

                    y += 25

                detected_hands = (
                    left_present + right_present
                )

                cv2.putText(
                    display_frame,
                    f"Hands detected: {detected_hands}",
                    (350, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 0),
                    2
                )

                # ------------------------------------------------
                # D. RECORDING STATUS
                # ------------------------------------------------

                status = (
                    f"RECORDING: {current_label}"
                    if recording
                    else "READY"
                )

                cv2.putText(
                    display_frame,
                    status,
                    (350, 80),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (0, 255, 0) if recording else (0, 200, 255),
                    2
                )

                cv2.imshow(
                    WINDOW_NAME,
                    display_frame
                )

                # ------------------------------------------------
                # E. KEYBOARD INPUT
                # ------------------------------------------------

                key = cv2.waitKey(1) & 0xFF

                if key in [ord("q"), ord("Q")]:
                    break

                key_char = (
                    chr(key)
                    if key != 255
                    else ""
                )

                # Start recording
                if (
                    not recording
                    and key_char in KEY_TO_LABEL
                ):

                    current_label = KEY_TO_LABEL[key_char]

                    sample_id = (
                        f"{current_label}_"
                        f"{int(time.time() * 1000)}"
                    )

                    frame_index = 0

                    duration = SIGN_CONFIG[
                        current_label
                    ]["recording_duration"]

                    record_end = (
                        time.monotonic() + duration
                    )

                    recording = True

                    print(
                        f"\nRecording: {current_label}"
                    )

                # ------------------------------------------------
                # F. SAVE VALID FRAMES
                # ------------------------------------------------

                if recording:

                    if detected_hands >= 1:

                        writer.writerow([
                            session_id,
                            sample_id,
                            current_label,
                            frame_index,
                            left_present,
                            right_present,
                            *features
                        ])

                        frame_index += 1

                    # End recording even if no hand was detected.
                    if time.monotonic() >= record_end:

                        recording = False

                        file.flush()

                        print(
                            f"Saved {frame_index} valid frames "
                            f"for {current_label}"
                        )


finally:

    # ------------------------------------------------------------
    # 9. RELEASE RESOURCES
    # ------------------------------------------------------------

    cap.release()

    cv2.destroyAllWindows()

    print("\nDataset collector stopped.")

    print(f"Dataset saved at: {CSV_PATH}")
