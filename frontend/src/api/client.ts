import type { LanguageCode } from '../types/signbridge';

// Empty string = same origin; the Vite dev server proxies /api to the backend.
// Set VITE_API_URL (e.g. https://api.example.com) for a deployed backend.
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export interface ComposeResult {
  sentence: string;
  source: 'llm' | 'fallback' | 'offline';
}

const GLOSS_TO_ENGLISH: Record<string, string> = {
  HELLO: 'hello',
  THANK_YOU: 'thank you',
  YES: 'yes',
  NO: 'no',
  PLEASE: 'please',
  HELP: 'help',
  STOP: 'stop',
  WATER: 'water',
  SORRY: 'sorry',
  GOODBYE: 'goodbye',
};

/** Used when the backend cannot be reached, so the app still produces a sentence. */
function offlineSentence(glosses: string[]): string {
  const text = glosses
    .map((g) => GLOSS_TO_ENGLISH[g] ?? g.replace(/_/g, ' ').toLowerCase())
    .join(', ');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) + '.' : '';
}

/** Ask the backend LLM to turn recognised sign glosses into one natural sentence. */
export async function composeSentence(
  glosses: string[],
  language: LanguageCode,
  context: string[] = [],
  signal?: AbortSignal
): Promise<ComposeResult> {
  try {
    const response = await fetch(`${API_BASE}/api/v1/sentence/compose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ glosses, language, context }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`);
    }

    const data = (await response.json()) as {
      sentence: string;
      source: 'llm' | 'fallback';
    };
    return { sentence: data.sentence, source: data.source };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    console.warn('SignBridge backend unavailable, using offline sentence:', error);
    return { sentence: offlineSentence(glosses), source: 'offline' };
  }
}
