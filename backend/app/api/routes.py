
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1", tags=["SignBridge"])


class TextRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "SignBridge",
        "message": "Backend is running successfully"
    }


@router.post("/text/prepare")
def prepare_text(request: TextRequest):
    clean_text = request.text.strip()

    if not clean_text:
        raise HTTPException(
            status_code=400,
            detail="Please enter some text."
        )

    return {
        "status": "success",
        "text": clean_text,
        "speak_on_frontend": True
    }


@router.post("/sign/predict")
async def predict_sign(video: UploadFile = File(...)):
    allowed_types = {
        "video/webm",
        "video/mp4",
        "video/quicktime"
    }

    if video.content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Unsupported video format."
        )

    contents = await video.read(20 * 1024 * 1024 + 1)

    if not contents:
        raise HTTPException(status_code=400, detail="Video is empty.")

    if len(contents) > 20 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Video exceeds 20 MB."
        )

    return {
        "status": "model_not_ready",
        "message": "Video received. Sign recognition model is not trained yet."
    }
