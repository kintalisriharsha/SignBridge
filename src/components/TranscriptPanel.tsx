import { useState, type FormEvent } from 'react';
import type { TranscriptEntry, UserRole } from '../types/signbridge';
import {
  HandIcon,
  RefreshIcon,
  ReplayIcon,
  SendIcon,
  SpeechIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from './Icons';

interface TranscriptPanelProps {
  entries: TranscriptEntry[];
  isMuted: boolean;
  role: UserRole;
  highContrastBorders: boolean;
  onToggleMute: () => void;
  onReplayWelcome: () => void;
  onSpeakEntry: (text: string) => void;
  onTryAgainSign: () => void;
  onSignOnAvatar: (text: string) => void;
  onSubmitMessage: (text: string) => void;
  onClearConversation: () => void;
}

export function TranscriptPanel({
  entries,
  isMuted,
  role,
  highContrastBorders,
  onToggleMute,
  onReplayWelcome,
  onSpeakEntry,
  onTryAgainSign,
  onSignOnAvatar,
  onSubmitMessage,
  onClearConversation,
}: TranscriptPanelProps) {
  const [draft, setDraft] = useState('');

  const borderClass = highContrastBorders ? 'border-slate-400' : 'border-slate-200';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSubmitMessage(trimmed);
    setDraft('');
  }

  return (
    <aside
      aria-label="Conversation transcript"
      className={`flex h-full flex-col rounded-[12px] border ${borderClass} bg-white`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-slate-900">Conversation</h2>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-sm font-medium text-slate-700">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearConversation}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-transparent px-3 py-2 text-base font-medium text-slate-600 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900"
        >
          <RefreshIcon className="h-4 w-4" />
          <span>Reset</span>
        </button>
      </div>

      {/* Transcript items */}
      <div
        aria-live="polite"
        className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5"
      >
        {entries.map((entry) => {
          if (entry.kind === 'welcome') {
            return (
              <article
                key={entry.id}
                className="rounded-[12px] border border-slate-200 bg-[#F7F9FB] p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-base font-semibold text-slate-900">
                    {entry.label}
                  </span>
                  <span className="text-sm text-slate-500">{entry.timestamp}</span>
                </div>

                <p className="text-[18px] leading-[1.55] text-slate-900">
                  {entry.text}
                </p>

                {entry.tags && entry.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2" aria-label="Supported modes">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[8px] border border-slate-200 bg-white px-2.5 py-1 text-sm font-medium text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onReplayWelcome}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <ReplayIcon className="h-4 w-4 text-[#0F766E]" />
                    <span>Replay</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-pressed={isMuted}
                    aria-label={isMuted ? 'Unmute spoken audio' : 'Mute spoken audio'}
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border px-4 py-2 text-base font-medium transition-colors ${
                      isMuted
                        ? 'border-amber-300 bg-[#FEF3C7] text-amber-950 hover:bg-amber-200/70'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isMuted ? (
                      <>
                        <VolumeMuteIcon className="h-4 w-4" />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <VolumeIcon className="h-4 w-4" />
                        <span>Mute</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          }

          if (entry.kind === 'signed') {
            return (
              <article
                key={entry.id}
                className="rounded-[12px] border border-slate-200 border-l-4 border-l-[#0F766E] bg-white p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                    <HandIcon className="h-4 w-4 text-[#0F766E]" />
                    <span>{entry.label}</span>
                  </span>

                  {typeof entry.confidence === 'number' && (
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-sm font-semibold text-emerald-900">
                      {entry.confidence}% sure
                    </span>
                  )}
                </div>

                <p className="text-[18px] font-medium leading-[1.55] text-slate-900">
                  {entry.text}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSpeakEntry(entry.text)}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#0F766E] bg-[#0F766E] px-4 py-2 text-base font-medium text-white transition-colors hover:bg-[#0D635C]"
                  >
                    <VolumeIcon className="h-4 w-4" />
                    <span>Speak it</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTryAgainSign}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <RefreshIcon className="h-4 w-4 text-slate-600" />
                    <span>Try again</span>
                  </button>
                </div>
              </article>
            );
          }

          return (
            <article
              key={entry.id}
              className="rounded-[12px] border border-slate-200 border-l-4 border-l-amber-500 bg-white p-4"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <SpeechIcon className="h-4 w-4 text-amber-700" />
                  <span>{entry.label}</span>
                </span>
                <span className="text-sm text-slate-500">{entry.timestamp}</span>
              </div>

              <p className="text-[18px] leading-[1.55] text-slate-900">
                {entry.text}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSignOnAvatar(entry.text)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-800 transition-colors hover:bg-slate-50"
                >
                  <HandIcon className="h-4 w-4 text-[#0F766E]" />
                  <span>Sign on avatar</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Quick text input for typing a phrase */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 p-4"
      >
        <label
          htmlFor="quick-phrase-input"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          {role === 'signing'
            ? 'Type text to speak aloud'
            : 'Type text to sign on avatar'}
        </label>
        <div className="flex gap-2">
          <input
            id="quick-phrase-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type a message..."
            className="min-h-[48px] flex-1 rounded-[12px] border border-slate-300 bg-[#F7F9FB] px-3.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-[#0F766E] focus:bg-white"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#0F766E] bg-[#0F766E] px-4 py-2 text-base font-medium text-white transition-colors hover:bg-[#0D635C] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-200 disabled:text-slate-500"
          >
            <SendIcon className="h-4 w-4" />
            <span>Send</span>
          </button>
        </div>
      </form>
    </aside>
  );
}
