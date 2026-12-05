import { useReducer, useState } from 'react';
import { initialPlayer, playerReducer, type PlayerEvent, type PlayerState } from '@ab/client-core';
import type { AudioSource } from '../audio-source.types';
import type { AudioPlayerControls, PlayerEngineInput } from '../player.types';
import { saveResume } from '../use-resume';
import { useAudioSource } from '../use-audio-source';

/**
 * One recording's player: the reducer holds the state, the AudioSource plays it. The stop is
 * saved on pause and skip, every few seconds while playing, and when the screen goes away.
 */
export function usePlayerEngine(input: PlayerEngineInput): AudioPlayerControls {
  // The saved stop is read once: a save while playing never restarts the source.
  const [startAt] = useState(input.startAt);
  const [state, dispatch] = useReducer(playerReducer, initialPlayer(startAt));
  const source = useAudioSource({ ...input, startAt, dispatch });
  const send = (event: PlayerEvent, effect: (s: PlayerState, media: AudioSource) => void) => {
    const next = playerReducer(state, event);
    dispatch(event);
    if (source.current) effect(next, source.current);
  };
  const save = (s: PlayerState): void =>
    saveResume({ id: input.id, position: s.position, duration: s.duration });
  const playing = state.status === 'playing';
  return {
    state,
    toggle: () => send({ type: playing ? 'pause' : 'play' }, (s, media) => {
      (playing ? media.pause : media.play)();
      save(s);
    }),
    skip: (direction) => send({ type: 'skip', direction }, (s, media) => {
      media.seekTo(s.position);
      save(s);
    }),
    setSpeed: (speed) => send({ type: 'speed', speed }, (s, media) => media.setRate(s.speed)),
    seek: (position) => send({ type: 'seek', position }, (s, media) => {
      media.seekTo(s.position);
      save(s);
    }),
    startOver: () => send({ type: 'seek', position: 0 }, (_s, media) => media.seekTo(0)),
  };
}
