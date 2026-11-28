import { useEffect } from 'react';
import type { PastConversation } from '../types/signbridge';
import { CloseIcon, HistoryIcon } from './Icons';

interface HistoryDrawerProps {
  isOpen: boolean;
  conversations: PastConversation[];
  activeConversationId: string;
  onClose: () => void;
  onSelectConversation: (conversation: PastConversation) => void;
}

export function HistoryDrawer({
  isOpen,
  conversations,
  activeConversationId,
  onClose,
  onSelectConversation,
}: HistoryDrawerProps) {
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
      aria-labelledby="history-drawer-title"
      className="fixed inset-0 z-50 flex justify-start bg-slate-900/45"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-r border-slate-200 bg-white"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <HistoryIcon className="h-5 w-5 text-[#0F766E]" />
            <h2
              id="history-drawer-title"
              className="text-lg font-semibold text-slate-900"
            >
              Past conversations
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close past conversations"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-slate-200 px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            <CloseIcon className="h-4 w-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  onSelectConversation(conv);
                  onClose();
                }}
                className={`flex min-h-[72px] w-full flex-col items-start rounded-[12px] border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-[#0F766E] bg-[#E6F4F2]'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-base font-semibold text-slate-900">
                    {conv.title}
                  </span>
                  <span className="text-sm text-slate-500">
                    {conv.entryCount} entries
                  </span>
                </div>
                <span className="mt-1 text-sm text-slate-600">
                  {conv.dateLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
