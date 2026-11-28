import { useEffect, useRef, useState } from 'react';
import type { UserRole } from '../types/signbridge';
import { CheckIcon, HandIcon, HandWaveLogo, SpeechIcon } from './Icons';

interface WelcomeModalProps {
  isOpen: boolean;
  initialRole: UserRole;
  initialRemember: boolean;
  onContinue: (role: UserRole, remember: boolean) => void;
}

export function WelcomeModal({
  isOpen,
  initialRole,
  initialRemember,
  onContinue,
}: WelcomeModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [rememberChoice, setRememberChoice] = useState(initialRemember);
  const continueBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSelectedRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    setRememberChoice(initialRemember);
  }, [initialRemember]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onContinue(selectedRole, rememberChoice);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onContinue, rememberChoice, selectedRole]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      aria-describedby="welcome-modal-subtitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-[520px] rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <HandWaveLogo className="mb-4 h-12 w-12" />
          <h1
            id="welcome-modal-title"
            className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px]"
          >
            Welcome to SignBridge
          </h1>
          <p
            id="welcome-modal-subtitle"
            className="mt-2 text-base text-slate-600"
          >
            Who is using this device right now?
          </p>
        </div>

        {/* Two large selectable cards */}
        <div
          role="radiogroup"
          aria-label="Choose who is using this device"
          className="mt-6 grid gap-3.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={selectedRole === 'signing'}
            onClick={() => setSelectedRole('signing')}
            className={`flex min-h-[88px] w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-colors ${
              selectedRole === 'signing'
                ? 'border-2 border-[#0F766E] bg-[#E6F4F2]'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] ${
                selectedRole === 'signing'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              <HandIcon className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <div className="text-base font-semibold text-slate-900">
                I use sign language
              </div>
              <div className="mt-0.5 text-sm leading-snug text-slate-600">
                Sign to the camera and your words are spoken aloud.
              </div>
            </div>
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                selectedRole === 'signing'
                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {selectedRole === 'signing' && <CheckIcon className="h-3.5 w-3.5" />}
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={selectedRole === 'speaking'}
            onClick={() => setSelectedRole('speaking')}
            className={`flex min-h-[88px] w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-colors ${
              selectedRole === 'speaking'
                ? 'border-2 border-[#0F766E] bg-[#E6F4F2]'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] ${
                selectedRole === 'speaking'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              <SpeechIcon className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <div className="text-base font-semibold text-slate-900">
                I speak
              </div>
              <div className="mt-0.5 text-sm leading-snug text-slate-600">
                Speak into the microphone and the avatar signs your words.
              </div>
            </div>
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                selectedRole === 'speaking'
                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {selectedRole === 'speaking' && <CheckIcon className="h-3.5 w-3.5" />}
            </span>
          </button>
        </div>

        {/* Remember my choice */}
        <label className="mt-5 flex min-h-[48px] cursor-pointer items-center gap-3 rounded-[12px] px-1 py-2 text-base text-slate-800 select-none">
          <input
            type="checkbox"
            checked={rememberChoice}
            onChange={(event) => setRememberChoice(event.target.checked)}
            className="h-5 w-5 rounded border-slate-300 accent-[#0F766E]"
          />
          <span>Remember my choice</span>
        </label>

        {/* Primary Continue button */}
        <button
          ref={continueBtnRef}
          type="button"
          onClick={() => onContinue(selectedRole, rememberChoice)}
          className="mt-3 flex min-h-[48px] w-full items-center justify-center rounded-[12px] border border-[#0F766E] bg-[#0F766E] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#0D635C]"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
