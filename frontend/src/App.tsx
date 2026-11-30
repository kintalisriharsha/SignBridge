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
import { composeSentence } from './api/client';
import {
  INITIAL_TRANSCRIPT,
  PAST_CONVERSATIONS,
  SAMPLE_GLOSS_SEQUENCES,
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

  // Incremented whenever a capture is cancelled so late backend replies are ignored.
  const composeRequestRef = useRef<number>(0);

  const signSampleIndexRef = useRef<number>(1);
  const speechSampleIndexRef = useRef<number>(1);
  const recognitionTimerRef = useRef<number | null>(null);
  const signingBurstTimerRef = useRef<number | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);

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
    composeRequestRef.current += 1;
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

  /** Glosses -> backend LLM -> transcript entry, avatar and spoken output. */
  const handleSignedGlosses = async (glosses: string[], confidence: number) => {
    const requestId = ++composeRequestRef.current;
    const { language: lang, entries: current } = latestRef.current;

    const recentContext = current
      .filter((entry) => entry.kind !== 'welcome')
      .slice(-3)
      .map((entry) => entry.text);

    const { sentence } = await composeSentence(glosses, lang, recentContext);

    // The person cancelled or started another capture while we waited.
    if (requestId !== composeRequestRef.current || !sentence) return;

    const { settings: currentSettings, language: currentLang, isMuted: muted } =
      latestRef.current;

    setEntries((prev) => [
      ...prev,
      {
        id: `sign-${Date.now()}`,
        kind: 'signed',
        label: 'Recognized from signs',
        text: sentence,
        confidence,
        timestamp: formatCurrentTime(),
      },
    ]);
    triggerAvatarSign(sentence);

    if (currentSettings.autoSpeakSigns) {
      speakText(sentence, {
        rate: currentSettings.speechRate,
        lang: currentLang,
        muted,
      });
    }
  };

  const handleToggleListening = () => {
    if (isListening) {
      stopActiveCapture();
      setShowCameraPreview(false);
      return;
    }

    setShowErrorBanner(false);
    setIsListening(true);

    if (role === 'signing') {
      setShowCameraPreview(true);
      // TEMPORARY: simulated detector. Replace with real landmark -> gloss
      // recognition once the model is trained.
      recognitionTimerRef.current = window.setTimeout(() => {
        const sample =
          SAMPLE_GLOSS_SEQUENCES[
            signSampleIndexRef.current % SAMPLE_GLOSS_SEQUENCES.length
          ];
        signSampleIndexRef.current += 1;

        setIsListening(false);
        setShowCameraPreview(false);
        void handleSignedGlosses(sample.glosses, sample.confidence);
      }, 2400);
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
    setActiveConversationId(conversation.id);
    setEntries(conversation.entries);
    setCaptionText('Welcome');
  };

  const handleClearConversation = () => {
    stopActiveCapture();
    setShowCameraPreview(false);
    setShowErrorBanner(false);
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
            setRole(nextRole);
          }}
        />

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
