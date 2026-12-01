import { useCallback, useRef, useState } from 'react';
import { predictSign, type PredictResult } from '../api/client';
import type { LanguageCode } from '../types/signbridge';

export function useSignRecorder(
  language: LanguageCode,
  onResult: (result: PredictResult) => void
) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' },
      audio: false,
    });
    streamRef.current = stream;

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
      setIsSending(true);
      try {
        const result = await predictSign(
          new Blob(chunks, { type: 'video/webm' }),
          language
        );
        onResult(result);
      } finally {
        setIsSending(false);
      }
    };

    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
  }, [language, onResult]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  return { isRecording, isSending, start, stop };
}
