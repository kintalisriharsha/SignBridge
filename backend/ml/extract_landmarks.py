
import cv2
import mediapipe as mp
import numpy as np
import time

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = PROJECT_ROOT / "backend" / "models" / "hand_landmarker.task"

BaseOptions = mp.tasks.BaseOptions
HandLandmarker = mp.tasks.vision.HandLandmarker
HandLandmarkerOptions = mp.tasks.vision.HandLandmarkerOptions
VisionRunningMode = mp.tasks.vision.RunningMode

options = HandLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=str(MODEL_PATH)),
    running_mode=VisionRunningMode.VIDEO,
    num_hands=2
)

cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Cannot access webcam")
    exit()

start_time = time.monotonic()
last_timestamp = 0

with HandLandmarker.create_from_options(options) as landmarker:

    while True:
        success, frame = cap.read()

        if not success:
            break

        frame = cv2.flip(frame, 1)

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb
        )

        timestamp = int((time.monotonic() - start_time) * 1000)
        timestamp = max(timestamp, last_timestamp + 1)
        last_timestamp = timestamp

        result = landmarker.detect_for_video(mp_image, timestamp)

        if result.hand_landmarks:

            for index, hand in enumerate(result.hand_landmarks):

                # Extract x, y and z coordinates
                landmarks = np.array([
                    [point.x, point.y, point.z]
                    for point in hand
                ])

                # Convert 21 landmarks into 63 features
                features = landmarks.flatten()

                print(f"\nHand {index + 1}")
                print("Number of landmarks:", len(landmarks))
                print("Number of features:", len(features))
                print("Feature values:", features.round(4))

        cv2.imshow("SignBridge - Landmark Extraction", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

cap.release()
cv2.destroyAllWindows()
