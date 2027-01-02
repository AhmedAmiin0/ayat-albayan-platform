import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { CamMicAnswer } from '../model/room-types';

/** The phone's answer comes with the return to the app; one still missing after this is lost. */
const LOST_AFTER_MS = 1000;

interface Question {
  answer: Promise<CamMicAnswer>;
  /** Stops waiting: what is known by now stands in for the answer. */
  letGo: () => void;
}

/**
 * One question to the phone at a time: Android answers a second one at once with nothing, which
 * would read as blocked. When Android rebuilds the app's window under its box, React Native never
 * hears the answer, so the wait ends soon after the return to the app. Leaving again (the box
 * itself does that) keeps the wait, and a late answer still counts for what is known.
 */
export function useOneQuestion(known: () => CamMicAnswer) {
  const open = useRef<Question | null>(null);
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const back = AppState.addEventListener('change', (state) => {
      clearTimeout(wait);
      const waiting = open.current;
      if (state === 'active' && waiting) wait = setTimeout(waiting.letGo, LOST_AFTER_MS);
    });
    return () => {
      clearTimeout(wait);
      back.remove();
    };
  }, []);
  const begin = (put: () => Promise<CamMicAnswer>): Question => {
    let letGo: () => void = () => undefined;
    const lost = new Promise<CamMicAnswer>((end) => {
      letGo = () => end(known());
    });
    const answer = Promise.race([put(), lost]).finally(() => {
      open.current = null;
    });
    return { answer, letGo };
  };
  return {
    asking: () => open.current?.answer ?? null,
    ask: (put: () => Promise<CamMicAnswer>) => {
      open.current ??= begin(put);
      return open.current.answer;
    },
  };
}
