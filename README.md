
# SignBridge

Two-way communication between Indian Sign Language (ISL) users and hearing people.

- **Sign to speech:** the camera tracks hand landmarks (MediaPipe), a model predicts the sign, and the result appears as text and is spoken aloud.
- **Speech to sign:** speech is converted to text and a 3D avatar signs it back.
- **Confidence and confirmation:** every recognized sign shows a confidence score and can be confirmed before it is spoken.
- **Multiple languages** for spoken output.

Built with: HTML/CSS/JavaScript, Three.js (VRM avatar), MediaPipe, Python, FastAPI, TensorFlow/PyTorch.
