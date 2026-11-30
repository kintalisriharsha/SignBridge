import { useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS } from '../data/mockConversations';
import type { LanguageCode } from '../types/signbridge';
import {
  CheckIcon,
  ChevronDownIcon,
  GlobeIcon,
  HandWaveLogo,
  HistoryIcon,
  SettingsIcon,
} from './Icons';

interface NavbarProps {
  language: LanguageCode;
  onChangeLanguage: (code: LanguageCode) => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export function Navbar({
  language,
  onChangeLanguage,
  onOpenHistory,
  onOpenSettings,
}: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const selectedLanguage =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!dropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [dropdownOpen]);

  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-[1360px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5 sm:px-6">
        {/* Left: History button */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="Open past conversations history"
            className="inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 sm:flex-row sm:gap-2 sm:px-3 sm:py-2 sm:text-base"
          >
            <HistoryIcon className="h-5 w-5 shrink-0 text-slate-700" />
            <span>History</span>
          </button>
        </div>

        {/* Center: Logo mark + SignBridge */}
        <div className="flex items-center justify-center gap-2 sm:gap-2.5">
          <HandWaveLogo className="h-8 w-8 shrink-0" />
          <span className="text-lg font-medium tracking-tight text-slate-900 sm:text-xl">
            SignBridge
          </span>
        </div>

        {/* Right: Language dropdown + Settings */}
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              aria-label={`Select language, current language ${selectedLanguage.label}`}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 sm:gap-2 sm:px-3 sm:text-base"
            >
              <GlobeIcon className="h-5 w-5 shrink-0 text-[#0F766E]" />
              <span>{selectedLanguage.label}</span>
              <ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-500" />
            </button>

            {dropdownOpen && (
              <ul
                role="listbox"
                aria-label="Available languages"
                className="absolute right-0 z-40 mt-2 w-56 rounded-[12px] border border-slate-200 bg-white p-1.5"
              >
                {LANGUAGE_OPTIONS.map((option) => {
                  const isSelected = option.code === language;
                  return (
                    <li key={option.code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChangeLanguage(option.code);
                          setDropdownOpen(false);
                        }}
                        className={`flex min-h-[48px] w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-base transition-colors ${
                          isSelected
                            ? 'bg-[#E6F4F2] font-medium text-[#0F766E]'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div>{option.label}</div>
                          <div className="text-xs text-slate-500">
                            {option.nativeLabel}
                          </div>
                        </div>
                        {isSelected && (
                          <CheckIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 sm:flex-row sm:gap-2 sm:px-3 sm:py-2 sm:text-base"
          >
            <SettingsIcon className="h-5 w-5 shrink-0 text-slate-700" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
}
