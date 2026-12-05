import { useEffect, useRef } from 'react';
import type { PlayerEvent } from '@ab/client-core';
import type { AudioSource } from './audio-source.types';
import { saveResume } from './use-resume';
import type { PlayerEngineInput } from './player.types';

/** Saved at most this often while the file plays. */
const SAVE_EVERY_SECONDS = 5;

type SourceInput = PlayerEngineInput & { dispatch: (event: PlayerEvent) => void };

/** Opens the source for this file, feeds its events to the reducer, saves and frees it on leave. */
export function useAudioSource(input: SourceInput): { current: AudioSource | null } {
  const source = useRef<AudioSource | null>(null);
  const { id, url, startAt, createSource, dispatch } = input;
  useEffect(() => {
    const heard = { position: startAt, duration: 0, saved: startAt };
    const keep = (): void => {
      heard.saved = heard.position;
      saveResume({ id, position: heard.position, duration: heard.duration });
    };
    const opened = createSource({ url, startAt, events: {
      onLoaded: (duration) => {
        heard.duration = duration;
        dispatch({ type: 'loaded', duration });
      },
      onTime: (position) => {
        heard.position = position;
        dispatch({ type: 'time', position });
        if (Math.abs(position - heard.saved) >= SAVE_EVERY_SECONDS) keep();
      },
      onEnded: () => {
        heard.position = heard.duration;
        keep();
        dispatch({ type: 'ended' });
      },
      onFailed: () => dispatch({ type: 'failed' }),
    } });
    source.current = opened;
    return () => {
      keep();
      opened.release();
      source.current = null;
    };
  }, [id, url, startAt, createSource, dispatch]);
  return source;
}
