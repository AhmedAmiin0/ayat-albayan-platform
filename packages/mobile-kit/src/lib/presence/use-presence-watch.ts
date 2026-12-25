import { type PresenceWatch, presenceWatchKey, watchPresence } from '@ab/client-core';
import { useEffect, useState } from 'react';
import { supabase } from '../http/supabase';
import { useScreenFocused } from '../../ui/connecting/use-screen-focus';
import { useAppActive } from './use-app-active';

const IDLE: PresenceWatch = { live: false, online: new Set<string>() };

/**
 * Who of `profileIds` is online now (docs/33 §1.1): subscribes, never tracks, to their topics while
 * this screen is focused and the app is in the foreground. Not joined (yet) = `live` false, and the
 * caller falls back to last seen (isOnline). `selfId`: the viewer, when the list may hold them.
 */
export function usePresenceWatch(
  profileIds: readonly string[],
  enabled: boolean,
  selfId = '',
): PresenceWatch {
  const focused = useScreenFocused();
  const active = useAppActive();
  const [watch, setWatch] = useState<PresenceWatch>(IDLE);
  // A sorted string, so the same people in a new array or order keep the same subscriptions.
  const key = presenceWatchKey(profileIds);
  const on = enabled && focused && active && key !== '';
  useEffect(() => {
    if (!on) return undefined;
    const input = { profileIds: key.split(','), selfId, onChange: setWatch };
    const stop = watchPresence(supabase, input);
    return () => {
      stop();
      setWatch(IDLE);
    };
  }, [on, key, selfId]);
  return on ? watch : IDLE;
}
