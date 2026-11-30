export type UserRole = 'signing' | 'speaking';

export type ScreenPreviewMode =
  | 'default'
  | 'welcome'
  | 'listening'
  | 'camera'
  | 'error';

export type LanguageCode = 'en-IN' | 'hi-IN' | 'ta-IN' | 'te-IN' | 'mr-IN';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}

export type TranscriptEntryKind = 'welcome' | 'signed' | 'speech';

export interface TranscriptEntry {
  id: string;
  kind: TranscriptEntryKind;
  label: string;
  text: string;
  confidence?: number;
  tags?: string[];
  timestamp: string;
}

export interface PastConversation {
  id: string;
  title: string;
  dateLabel: string;
  entryCount: number;
  entries: TranscriptEntry[];
}

export interface AppSettings {
  speechRate: number;
  avatarSpeed: number;
  autoSpeakSigns: boolean;
  showCameraGuide: boolean;
  highContrastBorders: boolean;
}
