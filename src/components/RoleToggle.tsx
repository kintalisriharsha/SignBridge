import type { UserRole } from '../types/signbridge';
import { HandIcon, SpeechIcon } from './Icons';

interface RoleToggleProps {
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
}

export function RoleToggle({ role, onChangeRole }: RoleToggleProps) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        role="radiogroup"
        aria-label="Communication mode"
        className="inline-flex rounded-[12px] border border-slate-200 bg-white p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={role === 'signing'}
          onClick={() => onChangeRole('signing')}
          className={`inline-flex min-h-[48px] items-center gap-2.5 rounded-[10px] px-5 py-2.5 text-base font-medium transition-colors ${
            role === 'signing'
              ? 'bg-[#0F766E] text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <HandIcon className="h-5 w-5 shrink-0" />
          <span>I'm signing</span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={role === 'speaking'}
          onClick={() => onChangeRole('speaking')}
          className={`inline-flex min-h-[48px] items-center gap-2.5 rounded-[10px] px-5 py-2.5 text-base font-medium transition-colors ${
            role === 'speaking'
              ? 'bg-[#0F766E] text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <SpeechIcon className="h-5 w-5 shrink-0" />
          <span>I'm speaking</span>
        </button>
      </div>

      <p className="inline-flex items-center gap-2 text-center text-sm text-slate-600">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[#0F766E]"
        />
        <span>
          {role === 'signing'
            ? 'Camera ready to translate your Indian Sign Language gestures'
            : 'Microphone ready to translate spoken words into sign language'}
        </span>
      </p>
    </div>
  );
}
