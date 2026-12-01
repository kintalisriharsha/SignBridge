import { useCallback, useEffect, useRef, useState } from 'react';
import { AvatarStage } from './components/AvatarStage';
import { CaptureButton } from './components/CaptureButton';
import { HistoryDrawer } from './components/HistoryDrawer';
import { Navbar } from './components/Navbar';
import { RoleToggle } from './components/RoleToggle';
import { ScreenPreviewBar } from './components/ScreenPreviewBar';
import { SettingsModal } from './components/SettingsModal';
import { TranscriptPanel } from './components/TranscriptPanel';
import { WelcomeModal } from './components/WelcomeModal';
import { predictSign, type PredictResult } from './api/client';
import {
  INITIAL_TRANSCRIPT,
  PAST_CONVERSATIONS,
  SAMPLE_SPEECH_PHRASES,
} from './data/mockConversations';
import type {
  AppSettings,
  LanguageCode,
  PastConversation,
  ScreenPreviewMode,
  TranscriptEntry,
  UserRole,
} from './types/signbridge';
import {
  createSpeechRecognition,
  speakText,
  stopSpeaking,
  type SpeechRecognitionInstance,
} from './utils/speech';

const STORAGE_ROLE_KEY = 'signbridge_remembered_role';
const MAX_RECORDING_MS = 3000;

function formatCurrentTime(): string {
  try {
    return new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export default function App() {
  const savedRole =
    typeof window !== 'undefined'
      ? (window.localStorage.getItem(STORAGE_ROLE_KEY) as UserRole | null)
      : null;

  const [role, setRole] = useState<UserRole>(savedRole ?? 'signing');
  const [language, setLanguage] = useState<LanguageCode>('en-IN');
  const [entries, setEntries] = useState<TranscriptEntry[]>(INITIAL_TRANSCRIPT);
  const [activeConversationId, setActiveConversationId] =
    useState<string>('conv-bus-stop');

  const [captionText, setCaptionText] = useState<string>('Welcome');
  const [isAvatarSigning, setIsAvatarSigning] = useState<boolean>(false);
  const [replayTrigger, setReplayTrigger] = useState<number>(0);

  const [isListening, setIsListening] = useState<boolean>(false);
  const [showCameraPreview, setShowCameraPreview] = useState<boolean>(false);
  const [showErrorBanner, setShowErrorBanner] = useState<boolean>(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState<boolean>(false);
  const [rememberChoice, setRememberChoice] = useState<boolean>(Boolean(savedRole));

  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Message from the backend or camera (model not ready, offline, blocked...)
  const [notice, setNotice] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>({
    speechRate: 1.0,
    avatarSpeed: 1.0,
    autoSpeakSigns: true,
    showCameraGuide: true,
    highContrastBorders: false,
  });

  // Timers and async callbacks must read the newest settings, not the values
  // captured when they were created.
  const latestRef = useRef({ settings, language, isMuted, entries });
  latestRef.current = { settings, language, isMuted, entries };

  // Incremented whenever a capture starts or is cancelled so late replies are ignored.
  const composeRequestRef = useRef<number>(0);

  const speechSampleIndexRef = useRef<number>(1);
  const recognitionTimerRef = useRef<number | null>(null);
  const signingBurstTimerRef = useRef<number | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const triggerAvatarSign = useCallback((phrase: string) => {
    setCaptionText(phrase);
    setIsAvatarSigning(true);
    setReplayTrigger((count) => count + 1);

    if (signingBurstTimerRef.current !== null) {
      window.clearTimeout(signingBurstTimerRef.current);
    }
    signingBurstTimerRef.current = window.setTimeout(() => {
      setIsAvatarSigning(false);
    }, 3200);
  }, []);

  const stopActiveCapture = useCallback(() => {
    // Invalidate any in-flight recording or upload.
    composeRequestRef.current += 1;

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop(); // onstop sees the changed id and discards the clip
      } catch {
        // Ignore stop errors if already ended
      }
    }
    recorderRef.current = null;

    if (recognitionTimerRef.current !== null) {
      window.clearTimeout(recognitionTimerRef.current);
      recognitionTimerRef.current = null;
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      speechRecognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopActiveCapture();
      if (signingBurstTimerRef.current !== null) {
        window.clearTimeout(signingBurstTimerRef.current);
      }
      stopSpeaking();
    };
  }, [stopActiveCapture]);

  /** Backend result -> transcript entry, avatar and spoken output (or a notice). */
  const handlePredictResult = (result: PredictResult) => {
    if (result.status === 'success' && result.sentence) {
      setNotice(null);
      const { settings: s, language: lang, isMuted: muted } = latestRef.current;
      const sentence = result.sentence;

      setEntries((prev) => [
        ...prev,
        {
          id: `sign-${Date.now()}`,
          kind: 'signed',
          label: 'Recognized from signs',
          text: sentence,
          confidence: result.confidence ?? undefined,
          timestamp: formatCurrentTime(),
        },
      ]);
      triggerAvatarSign(sentence);

      if (s.autoSpeakSigns) {
        speakText(sentence, { rate: s.speechRate, lang, muted });
      }
    } else if (result.message) {
      // model_not_ready or error
      setNotice(result.message);
    }
  };

  /** Stop recording normally; the recorder's onstop uploads the clip. */
  const finishSignRecording = () => {
    if (recognitionTimerRef.current !== null) {
      window.clearTimeout(recognitionTimerRef.current);
      recognitionTimerRef.current = null;
    }
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const startSignRecording = async () => {
    const requestId = ++composeRequestRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });

      // Cancelled while the permission prompt was open.
      if (requestId !== composeRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      // Safari has no webm recording; the backend accepts mp4 too.
      const mimeType = ['video/webm', 'video/mp4'].find((type) =>
        MediaRecorder.isTypeSupported(type)
      );
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (requestId !== composeRequestRef.current) return; // cancelled

        recorderRef.current = null;
        setIsListening(false);
        setShowCameraPreview(false);

        if (chunks.length === 0) {
          setNotice('No video was captured. Please try again.');
          return;
        }

        const type = (recorder.mimeType || 'video/webm').split(';')[0];
        const result = await predictSign(
          new Blob(chunks, { type }),
          latestRef.current.language
        );

        if (requestId !== composeRequestRef.current) return; // cancelled while uploading
        handlePredictResult(result);
      };

      recorderRef.current = recorder;
      recorder.start();

      // Auto-stop if the person does not tap again.
      recognitionTimerRef.current = window.setTimeout(
        finishSignRecording,
        MAX_RECORDING_MS
      );
    } catch {
      if (requestId !== composeRequestRef.current) return;
      setIsListening(false);
      setShowCameraPreview(false);
      setNotice('Camera access was blocked. Allow the camera and try again.');
    }
  };

  const handleToggleListening = () => {
    if (isListening) {
      // A second tap while signing finishes the clip and sends it.
      if (role === 'signing' && recorderRef.current?.state === 'recording') {
        finishSignRecording();
        return;
      }
      stopActiveCapture();
      setShowCameraPreview(false);
      return;
    }

    setShowErrorBanner(false);
    setNotice(null);
    setIsListening(true);

    if (role === 'signing') {
      setShowCameraPreview(true);
      void startSignRecording();
    } else {
      setShowCameraPreview(false);
      const recognition = createSpeechRecognition(language);

      if (recognition) {
        speechRecognitionRef.current = recognition;
        let receivedResult = false;

        recognition.onresult = (event) => {
          const transcript = event.results[0]?.[0]?.transcript?.trim();
          if (transcript) {
            receivedResult = true;
            const nextEntry: TranscriptEntry = {
              id: `speech-${Date.now()}`,
              kind: 'speech',
              label: 'Heard from speech',
              text: transcript,
              timestamp: formatCurrentTime(),
            };
            setEntries((prev) => [...prev, nextEntry]);
            triggerAvatarSign(transcript);
          }
          setIsListening(false);
        };

        recognition.onerror = () => {
          setIsListening(false);
        };

        recognition.onend = () => {
          if (!receivedResult) {
            setIsListening(false);
          }
        };

        try {
          recognition.start();
          return;
        } catch {
          // Fall back to simulated phrase if microphone permission is unavailable
        }
      }

      recognitionTimerRef.current = window.setTimeout(() => {
        const phrase =
          SAMPLE_SPEECH_PHRASES[
            speechSampleIndexRef.current % SAMPLE_SPEECH_PHRASES.length
          ];
        speechSampleIndexRef.current += 1;

        const nextEntry: TranscriptEntry = {
          id: `speech-${Date.now()}`,
          kind: 'speech',
          label: 'Heard from speech',
          text: phrase,
          timestamp: formatCurrentTime(),
        };

        setEntries((prev) => [...prev, nextEntry]);
        setIsListening(false);
        triggerAvatarSign(phrase);
      }, 2200);
    }
  };

  const handleContinueFromWelcome = (chosenRole: UserRole, remember: boolean) => {
    setRole(chosenRole);
    setRememberChoice(remember);
    if (typeof window !== 'undefined') {
      if (remember) {
        window.localStorage.setItem(STORAGE_ROLE_KEY, chosenRole);
      } else {
        window.localStorage.removeItem(STORAGE_ROLE_KEY);
      }
    }
    setIsWelcomeOpen(false);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpeaking();
      }
      return next;
    });
  };

  const handleReplayWelcome = () => {
    triggerAvatarSign('Welcome');
    speakText(
      'Welcome to SignBridge. Sign to the camera and your words are spoken aloud. When someone speaks, their words appear here.',
      {
        rate: settings.speechRate,
        lang: language,
        muted: isMuted,
      }
    );
  };

  const handleSpeakEntry = (text: string) => {
    speakText(text, {
      rate: settings.speechRate,
      lang: language,
      muted: isMuted,
    });
  };

  const handleSubmitMessage = (text: string) => {
    if (role === 'signing') {
      const nextEntry: TranscriptEntry = {
        id: `sign-typed-${Date.now()}`,
        kind: 'signed',
        label: 'Recognized from signs',
        text,
        confidence: 100,
        timestamp: formatCurrentTime(),
      };
      setEntries((prev) => [...prev, nextEntry]);
      triggerAvatarSign(text);
      if (settings.autoSpeakSigns) {
        speakText(text, {
          rate: settings.speechRate,
          lang: language,
          muted: isMuted,
        });
      }
    } else {
      const nextEntry: TranscriptEntry = {
        id: `speech-typed-${Date.now()}`,
        kind: 'speech',
        label: 'Heard from speech',
        text,
        timestamp: formatCurrentTime(),
      };
      setEntries((prev) => [...prev, nextEntry]);
      triggerAvatarSign(text);
    }
  };

  const handleSelectConversation = (conversation: PastConversation) => {
    stopActiveCapture();
    setNotice(null);
    setActiveConversationId(conversation.id);
    setEntries(conversation.entries);
    setCaptionText('Welcome');
  };

  const handleClearConversation = () => {
    stopActiveCapture();
    setShowCameraPreview(false);
    setShowErrorBanner(false);
    setNotice(null);
    setEntries(INITIAL_TRANSCRIPT);
    setCaptionText('Welcome');
  };

  const activeScreenMode: ScreenPreviewMode = isWelcomeOpen
    ? 'welcome'
    : showErrorBanner
      ? 'error'
      : showCameraPreview
        ? 'camera'
        : isListening
          ? 'listening'
          : 'default';

  const handleSelectPreviewScreen = (screen: ScreenPreviewMode) => {
    stopActiveCapture();
    setIsWelcomeOpen(false);
    setShowCameraPreview(false);
    setShowErrorBanner(false);

    if (screen === 'welcome') {
      setIsWelcomeOpen(true);
    } else if (screen === 'listening') {
      setRole('signing');
      setIsListening(true);
    } else if (screen === 'camera') {
      setRole('signing');
      setShowCameraPreview(true);
      setIsListening(true);
    } else if (screen === 'error') {
      setRole('signing');
      setShowErrorBanner(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-slate-900 pb-36 lg:pb-10">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[12px] focus:bg-[#0F766E] focus:px-4 focus:py-3 focus:text-base focus:font-medium focus:text-white"
      >
        Skip to main workspace
      </a>

      <Navbar
        language={language}
        onChangeLanguage={setLanguage}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main
        id="main-workspace"
        className="mx-auto max-w-[1360px] px-4 pt-5 sm:px-6 lg:pt-6"
      >
        {/* Role toggle centered below navbar */}
        <RoleToggle
          role={role}
          onChangeRole={(nextRole) => {
            stopActiveCapture();
            setShowCameraPreview(false);
            setShowErrorBanner(false);
            setNotice(null);
            setRole(nextRole);
          }}
        />

        {/* Backend / camera message */}
        {notice && (
          <div
            role="status"
            className="mx-auto mt-4 flex max-w-[720px] items-center justify-between gap-3 rounded-[12px] border border-amber-300 bg-[#FEF3C7] px-4 py-3 text-base text-amber-950"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="inline-flex min-h-[48px] items-center rounded-[12px] px-3 text-base font-medium underline-offset-4 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Desktop two-column layout (~65% stage / ~35% transcript), single-column on mobile */}
        <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[65fr_35fr]">
          {/* Left/Center column: Avatar Stage + Desktop Capture Button */}
          <div className="flex flex-col items-center gap-6">
            <AvatarStage
              captionText={captionText}
              isListening={isListening}
              isSigning={isAvatarSigning}
              showCameraPreview={showCameraPreview}
              showErrorBanner={showErrorBanner}
              avatarSpeed={settings.avatarSpeed}
              replayTrigger={replayTrigger}
              onRetryHands={() => {
                setShowErrorBanner(false);
                handleToggleListening();
              }}
              onDismissError={() => setShowErrorBanner(false)}
            />

            {/* Desktop big circular capture button under the stage */}
            <div className="hidden lg:block">
              <CaptureButton
                role={role}
                isListening={isListening}
                onToggleListening={handleToggleListening}
              />
            </div>
          </div>

          {/* Right column: Transcript Panel */}
          <div className="w-full lg:h-[648px]">
            <TranscriptPanel
              entries={entries}
              isMuted={isMuted}
              role={role}
              highContrastBorders={settings.highContrastBorders}
              onToggleMute={handleToggleMute}
              onReplayWelcome={handleReplayWelcome}
              onSpeakEntry={handleSpeakEntry}
              onTryAgainSign={() => {
                setRole('signing');
                setShowErrorBanner(false);
                if (!isListening) {
                  handleToggleListening();
                }
              }}
              onSignOnAvatar={(text) => triggerAvatarSign(text)}
              onSubmitMessage={handleSubmitMessage}
              onClearConversation={handleClearConversation}
            />
          </div>
        </div>

        {/* Screen & state switcher for quick visual verification */}
        <ScreenPreviewBar
          activeScreen={activeScreenMode}
          onSelectScreen={handleSelectPreviewScreen}
        />
      </main>

      {/* Mobile fixed bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <CaptureButton
          role={role}
          isListening={isListening}
          onToggleListening={handleToggleListening}
        />
      </div>

      {/* Modals and Drawers */}
      <WelcomeModal
        isOpen={isWelcomeOpen}
        initialRole={role}
        initialRemember={rememberChoice}
        onContinue={handleContinueFromWelcome}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        conversations={PAST_CONVERSATIONS}
        activeConversationId={activeConversationId}
        onClose={() => setIsHistoryOpen(false)}
        onSelectConversation={handleSelectConversation}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onUpdateSettings={setSettings}
        onOpenWelcomeModal={() => setIsWelcomeOpen(true)}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
