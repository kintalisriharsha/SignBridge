import type { LanguageOption, PastConversation, TranscriptEntry } from '../types/signbridge';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en-IN', label: 'English', nativeLabel: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
];

export const INITIAL_TRANSCRIPT: TranscriptEntry[] = [
  {
    id: 'entry-welcome',
    kind: 'welcome',
    label: 'SignBridge',
    text: 'Welcome to SignBridge. Sign to the camera and your words are spoken aloud. When someone speaks, their words appear here.',
    tags: ['Text', 'Signed', 'Spoken'],
    timestamp: 'Just now',
  },
  {
    id: 'entry-sign-1',
    kind: 'signed',
    label: 'Recognized from signs',
    text: 'Where is the bus stop?',
    confidence: 92,
    timestamp: '10:41 AM',
  },
  {
    id: 'entry-speech-1',
    kind: 'speech',
    label: 'Heard from speech',
    text: 'The bus stop is on the next street.',
    timestamp: '10:42 AM',
  },
];

export const SAMPLE_SIGN_PHRASES: Array<{ text: string; confidence: number }> = [
  { text: 'Where is the bus stop?', confidence: 92 },
  { text: 'Thank you for your help.', confidence: 96 },
  { text: 'Could you please speak a little slower?', confidence: 89 },
  { text: 'What time does the train arrive?', confidence: 94 },
  { text: 'I need directions to the pharmacy.', confidence: 91 },
];

/**
 * TEMPORARY: stands in for the real sign-recognition model until it is trained.
 * Each entry is the ordered list of glosses the detector would output for one
 * signed utterance. Glosses match backend/ml/sign_config.py.
 */
export const SAMPLE_GLOSS_SEQUENCES: Array<{ glosses: string[]; confidence: number }> = [
  { glosses: ['HELLO', 'HELP', 'PLEASE'], confidence: 92 },
  { glosses: ['WATER', 'PLEASE'], confidence: 96 },
  { glosses: ['SORRY', 'STOP'], confidence: 89 },
  { glosses: ['THANK_YOU', 'GOODBYE'], confidence: 94 },
  { glosses: ['HELP', 'PLEASE', 'YES'], confidence: 91 },
];

export const SAMPLE_SPEECH_PHRASES: string[] = [
  'The bus stop is on the next street.',
  'Walk straight ahead and turn left at the signal.',
  'The next train arrives in ten minutes.',
  'Sure, I can help you find the pharmacy.',
];

export const PAST_CONVERSATIONS: PastConversation[] = [
  {
    id: 'conv-bus-stop',
    title: 'Asking for the bus stop',
    dateLabel: 'Today, 10:41 AM',
    entryCount: 3,
    entries: INITIAL_TRANSCRIPT,
  },
  {
    id: 'conv-clinic',
    title: 'Clinic reception check-in',
    dateLabel: 'Yesterday, 4:15 PM',
    entryCount: 3,
    entries: [
      INITIAL_TRANSCRIPT[0],
      {
        id: 'hist-clinic-1',
        kind: 'signed',
        label: 'Recognized from signs',
        text: 'I have an appointment with Dr. Rao at four.',
        confidence: 94,
        timestamp: '4:15 PM',
      },
      {
        id: 'hist-clinic-2',
        kind: 'speech',
        label: 'Heard from speech',
        text: 'Please take a seat in waiting area two. We will call you shortly.',
        timestamp: '4:16 PM',
      },
    ],
  },
  {
    id: 'conv-bank',
    title: 'Bank counter assistance',
    dateLabel: 'Nov 25, 11:20 AM',
    entryCount: 3,
    entries: [
      INITIAL_TRANSCRIPT[0],
      {
        id: 'hist-bank-1',
        kind: 'signed',
        label: 'Recognized from signs',
        text: 'I would like to update my phone number.',
        confidence: 90,
        timestamp: '11:20 AM',
      },
      {
        id: 'hist-bank-2',
        kind: 'speech',
        label: 'Heard from speech',
        text: 'Please show your identification card at counter three.',
        timestamp: '11:21 AM',
      },
    ],
  },
];
