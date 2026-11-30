import { useEffect } from 'react';
import type { AppSettings } from '../types/signbridge';
import { CloseIcon, SettingsIcon } from './Icons';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenWelcomeModal: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  onUpdateSettings,
  onOpenWelcomeModal,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] rounded-[12px] border border-slate-200 bg-white"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="h-5 w-5 text-[#0F766E]" />
            <h2
              id="settings-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              Settings
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-slate-200 px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            <CloseIcon className="h-4 w-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="speech-rate-range"
                className="text-base font-medium text-slate-900"
              >
                Spoken voice speed
              </label>
              <span className="text-sm font-medium text-slate-600">
                {settings.speechRate.toFixed(1)}x
              </span>
            </div>
            <input
              id="speech-rate-range"
              type="range"
              min="0.7"
              max="1.3"
              step="0.1"
              value={settings.speechRate}
              onChange={(event) =>
                onUpdateSettings({
                  ...settings,
                  speechRate: parseFloat(event.target.value),
                })
              }
              className="h-2 w-full cursor-pointer accent-[#0F766E]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="avatar-speed-range"
                className="text-base font-medium text-slate-900"
              >
                Avatar signing speed
              </label>
              <span className="text-sm font-medium text-slate-600">
                {settings.avatarSpeed.toFixed(1)}x
              </span>
            </div>
            <input
              id="avatar-speed-range"
              type="range"
              min="0.6"
              max="1.5"
              step="0.1"
              value={settings.avatarSpeed}
              onChange={(event) =>
                onUpdateSettings({
                  ...settings,
                  avatarSpeed: parseFloat(event.target.value),
                })
              }
              className="h-2 w-full cursor-pointer accent-[#0F766E]"
            />
          </div>

          <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-slate-200 px-4 py-2.5">
            <span className="text-base font-medium text-slate-800">
              Speak recognized signs aloud automatically
            </span>
            <input
              type="checkbox"
              checked={settings.autoSpeakSigns}
              onChange={(event) =>
                onUpdateSettings({
                  ...settings,
                  autoSpeakSigns: event.target.checked,
                })
              }
              className="h-5 w-5 accent-[#0F766E]"
            />
          </label>

          <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-slate-200 px-4 py-2.5">
            <span className="text-base font-medium text-slate-800">
              Stronger panel borders
            </span>
            <input
              type="checkbox"
              checked={settings.highContrastBorders}
              onChange={(event) =>
                onUpdateSettings({
                  ...settings,
                  highContrastBorders: event.target.checked,
                })
              }
              className="h-5 w-5 accent-[#0F766E]"
            />
          </label>

          <div className="border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWelcomeModal();
              }}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-800 hover:bg-slate-50"
            >
              Show welcome setup screen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
