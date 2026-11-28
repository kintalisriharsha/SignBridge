import type { ScreenPreviewMode } from '../types/signbridge';

interface ScreenPreviewBarProps {
  activeScreen: ScreenPreviewMode;
  onSelectScreen: (screen: ScreenPreviewMode) => void;
}

const SCREEN_OPTIONS: Array<{ id: ScreenPreviewMode; label: string }> = [
  { id: 'default', label: 'Default view' },
  { id: 'welcome', label: 'Welcome modal' },
  { id: 'listening', label: 'Listening state' },
  { id: 'camera', label: 'Camera guide' },
  { id: 'error', label: 'Lighting notice' },
];

export function ScreenPreviewBar({
  activeScreen,
  onSelectScreen,
}: ScreenPreviewBarProps) {
  return (
    <nav
      aria-label="Preview application screens and states"
      className="mx-auto mt-6 max-w-[1360px] rounded-[12px] border border-slate-200 bg-white px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-600">
          Preview screens and states
        </span>
        <div className="flex flex-wrap gap-2">
          {SCREEN_OPTIONS.map((option) => {
            const isSelected = option.id === activeScreen;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectScreen(option.id)}
                className={`inline-flex min-h-[48px] items-center rounded-[12px] border px-3.5 py-2 text-sm font-medium transition-colors ${
                  isSelected
                    ? 'border-[#0F766E] bg-[#E6F4F2] text-[#0F766E]'
                    : 'border-slate-200 bg-[#F7F9FB] text-slate-700 hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
