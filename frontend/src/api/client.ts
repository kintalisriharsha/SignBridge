import type { LanguageCode } from '../types/signbridge';

// Empty string = same origin; the Vite dev server proxies /api to the backend.
// Set VITE_API_URL (e.g. https://signbridge-gm02.onrender.com) for a separate backend.
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export interface PredictResult {
  status: 'success' | 'model_not_ready' | 'error' | 'offline';
  message: string;
  glosses?: string[];
  sentence?: string | null;
  confidence?: number | null;
}

/** Upload a recorded clip of signing to the backend for recognition. */
export async function predictSign(
  video: Blob,
  _language: LanguageCode = 'en-IN',
  signal?: AbortSignal
): Promise<PredictResult> {
  // Backend accepts only: video/webm, video/mp4, video/quicktime.
  // MediaRecorder often reports "video/webm;codecs=vp8", which would get a 415.
  const baseType = (video.type || 'video/webm').split(';')[0];
  const extension =
    baseType === 'video/mp4' ? 'mp4' : baseType === 'video/quicktime' ? 'mov' : 'webm';
  const file = new File([video], `sign.${extension}`, { type: baseType });

  const form = new FormData();
  form.append('video', file); // must match the `video` parameter in routes.py

  try {
    const response = await fetch(`${API_BASE}/api/v1/sign/predict`, {
      method: 'POST',
      body: form, // do not set Content-Type; the browser adds the boundary
      signal,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return {
        status: 'error',
        message: err.detail ?? `Backend responded with ${response.status}`,
      };
    }

    return (await response.json()) as PredictResult;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    // Log for developers only; show nothing to the user.
    console.warn('SignBridge backend unavailable:', error);
    return { status: 'offline', message: '' };
  }
}
