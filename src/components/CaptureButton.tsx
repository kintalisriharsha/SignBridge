import type { UserRole } from '../types/signbridge';
import { CameraIcon, MicIcon } from './Icons';

interface CaptureButtonProps {
  role: UserRole;
  isListening: boolean;
  onToggleListening: () => void;
}

export function CaptureButton({
  role,
  isListening,
  onToggleListening,
}: CaptureButtonProps) {
  const isSigningMode = role === 'signing';

  const statusText = isSigningMode
    ? isListening
      ? 'Watching your signs…'
      : 'Tap to watch your signs'
    : isListening
      ? 'Listening to your speech…'
      : 'Tap to listen';

  const buttonLabel = isSigningMode
    ? isListening
      ? 'Stop watching signs'
      : 'Tap to watch your signs'
    : isListening
      ? 'Stop listening'
      : 'Tap to listen';

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 text-center">
      <div className="relative inline-flex items-center justify-center">
        {isListening && (
          <>
            <span
              aria-hidden="true"
              className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full border-4 border-[#0F766E]/45"
            />
            <span
              aria-hidden="true"
              className="animate-pulse-ring-delayed pointer-events-none absolute inset-0 rounded-full border-2 border-[#0F766E]/30"
            />
          </>
        )}

        <button
          type="button"
          onClick={onToggleListening}
          aria-pressed={isListening}
          aria-label={buttonLabel}
          className={`relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full border transition-colors ${
            isListening
              ? 'border-[#0D635C] bg-[#0D635C] text-white'
              : 'border-[#0F766E] bg-[#0F766E] text-white hover:bg-[#0D635C]'
          }`}
        >
          {isSigningMode ? (
            <CameraIcon className="h-8 w-8" />
          ) : (
            <MicIcon className="h-8 w-8" />
          )}
        </button>
      </div>

      <p
        aria-live="polite"
        className={`text-base font-medium ${
          isListening ? 'text-[#0F766E]' : 'text-slate-800'
        }`}
      >
        {statusText}
      </p>
    </div>
  );
}
