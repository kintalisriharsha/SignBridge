import { useEffect, useRef, useState } from 'react';
import { AlertIcon, CameraIcon, RefreshIcon } from './Icons';
import { VrmAvatarStage } from './VrmAvatarStage';

interface AvatarStageProps {
  captionText: string;
  isListening: boolean;
  isSigning: boolean;
  showCameraPreview: boolean;
  showErrorBanner: boolean;
  avatarSpeed: number;
  replayTrigger: number;
  onRetryHands: () => void;
  onDismissError: () => void;
}

export function AvatarStage({
  captionText,
  isListening,
  isSigning,
  showCameraPreview,
  showErrorBanner,
  avatarSpeed,
  replayTrigger,
  onRetryHands,
  onDismissError,
}: AvatarStageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasWebcam, setHasWebcam] = useState(false);

  useEffect(() => {
    if (!showCameraPreview) {
      setHasWebcam(false);
      return;
    }

    let activeStream: MediaStream | null = null;
    let cancelled = false;

    async function startPreview() {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasWebcam(true);
      } catch {
        setHasWebcam(false);
      }
    }

    startPreview();

    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [showCameraPreview]);

  const statusLabel = isListening
    ? 'Watching your signs'
    : isSigning
      ? 'Avatar signing'
      : 'Avatar ready';

  return (
    <section
      aria-label="Sign language avatar stage"
      className="relative w-full overflow-hidden rounded-[12px] border border-slate-800 bg-[radial-gradient(circle_at_50%_40%,#2B3B55_0%,#1E293B_58%,#141D2C_100%)]"
    >
      {/* Calm error state banner */}
      {showErrorBanner && (
        <div
          role="alert"
          aria-live="assertive"
          className="relative z-20 m-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-300 bg-[#FEF3C7] px-4 py-3 text-amber-950 sm:m-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-amber-200/80 text-amber-900">
              <AlertIcon className="h-5 w-5" />
            </span>
            <p className="text-base font-medium leading-snug">
              Couldn't see your hands. Try better light.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRetryHands}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-amber-400 bg-white px-4 py-2 text-base font-medium text-amber-950 transition-colors hover:bg-amber-100"
            >
              <RefreshIcon className="h-4 w-4" />
              <span>Try again</span>
            </button>
            <button
              type="button"
              onClick={onDismissError}
              className="inline-flex min-h-[48px] items-center rounded-[12px] border border-transparent px-3 py-2 text-base font-medium text-amber-900 underline-offset-4 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="relative h-[380px] w-full py-4 sm:h-[460px] sm:py-5 lg:h-[520px] lg:py-6">
        {/* Top-left stage status pill */}
        <div className="pointer-events-none absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-[12px] border border-slate-700/80 bg-slate-900/75 px-3 py-1.5 text-sm font-medium text-slate-100 backdrop-blur-sm">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isListening
                ? 'bg-amber-400'
                : isSigning
                  ? 'bg-emerald-400'
                  : 'bg-teal-400'
            }`}
          />
          <span>{statusLabel}</span>
        </div>

        {/* Three.js 3D VRM human avatar */}
        <VrmAvatarStage
          captionText={captionText}
          isSigning={isSigning}
          avatarSpeed={avatarSpeed}
          replayTrigger={replayTrigger}
        />

        {/* Small camera preview overlay with faint hand-outline guide */}
        {showCameraPreview && (
          <div
            aria-label="Camera preview with hand placement guide"
            className="absolute right-4 top-16 z-20 w-[210px] overflow-hidden rounded-[12px] border border-slate-600 bg-slate-900/95 sm:bottom-4 sm:top-auto sm:w-[248px]"
          >
            <div className="relative h-[132px] w-full bg-gradient-to-b from-slate-800 to-slate-900 sm:h-[150px]">
              {hasWebcam ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-slate-800/80 px-3 text-center">
                  <CameraIcon className="mb-1 h-5 w-5 text-slate-400" />
                  <span className="text-xs font-medium text-slate-300">
                    Camera preview ready
                  </span>
                </div>
              )}

              {/* Faint left and right hand-outline placement guide */}
              <svg
                viewBox="0 0 240 140"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <rect
                  x="10"
                  y="10"
                  width="220"
                  height="120"
                  rx="10"
                  stroke="rgba(255,255,255,0.22)"
                  strokeDasharray="5 5"
                  strokeWidth="1.4"
                />
                {/* Left hand outline */}
                <path
                  d="M66 98V67c0-3 2.5-5.5 5.5-5.5S77 64 77 67v18m0-22V56c0-3 2.5-5.5 5.5-5.5S88 53 88 56v27m0-23V58c0-3 2.5-5.5 5.5-5.5S99 55 99 58v26m0-17c0-2.8 2.2-5 5-5s5 2.2 5 5v22c0 12-9 20-20 20-7 0-12.5-3.4-16.5-9.5L60 88c-1.5-2.4-.7-5.5 1.7-7 2.2-1.4 5-.8 6.5 1.3L71 86"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Right hand outline */}
                <path
                  d="M174 98V67c0-3-2.5-5.5-5.5-5.5S163 64 163 67v18m0-22V56c0-3-2.5-5.5-5.5-5.5S152 53 152 56v27m0-23V58c0-3-2.5-5.5-5.5-5.5S141 55 141 58v26m0-17c0-2.8-2.2-5-5-5s-5 2.2-5 5v22c0 12 9 20 20 20 7 0 12.5-3.4 16.5-9.5L180 88c1.5-2.4.7-5.5-1.7-7-2.2-1.4-5-.8-6.5 1.3L169 86"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="border-t border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium leading-snug text-slate-100">
              Move closer so both hands are visible
            </div>
          </div>
        )}

        {/* Bottom-left caption chip */}
        <div
          aria-live="polite"
          className="absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)] rounded-[12px] border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-base font-medium text-white sm:max-w-[60%]"
        >
          <span className="text-teal-300">Avatar signs:</span>{' '}
          <span>{captionText}</span>
        </div>
      </div>
    </section>
  );
}
