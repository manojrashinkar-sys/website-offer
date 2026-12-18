import { useCallback, useEffect, useRef, useState } from 'react';
import { isMarathi } from '../i18n/core';

interface SpeechEvent { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Recogniser {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const recogniser = (): (new () => Recogniser) | undefined => {
  const host = window as unknown as Record<string, new () => Recogniser>;
  return host.SpeechRecognition ?? host.webkitSpeechRecognition;
};

/**
 * Speech to text, using the browser's own recogniser. `onText` gets the words
 * as they are heard, and once more with `done` when the speaker stops.
 * `supported` is false where the browser has none, so the button can hide.
 */
export function useVoice(onText: (text: string, done: boolean) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');
  const live = useRef<Recogniser | null>(null);
  const latest = useRef(onText);
  latest.current = onText;

  useEffect(() => {
    setSupported(Boolean(recogniser()));
    return () => { live.current?.abort(); live.current = null; };
  }, []);

  const toggle = useCallback(() => {
    if (live.current) { live.current.stop(); return; }
    const Maker = recogniser();
    if (!Maker) return;
    const ear = new Maker();
    let heard = '';
    ear.lang = isMarathi() ? 'mr-IN' : 'en-IN';
    ear.interimResults = true;
    ear.onresult = (event) => {
      heard = Array.from(event.results, (result) => result[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
      latest.current(heard, false);
    };
    ear.onerror = (event) => {
      if (event.error === 'aborted') return;
      setProblem(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Please allow the microphone in your browser, or type instead.'
        : event.error === 'no-speech' ? 'Nothing was heard. Please try again.' : 'Voice is not available just now. Please type instead.');
    };
    ear.onend = () => {
      const mine = live.current === ear;
      live.current = null;
      setListening(false);
      if (mine && heard) latest.current(heard, true);
    };
    setProblem('');
    live.current = ear;
    try { ear.start(); setListening(true); } catch { live.current = null; }
  }, []);

  return { supported, listening, problem, toggle };
}
