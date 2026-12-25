import { presenceSelfQuery, trackSelf } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { meQuery } from '@ab/web-kit/auth/me';
import { call } from '@ab/web-kit/lib/http/api';
import { supabase } from '@ab/web-kit/lib/http/supabase';

const selfQuery = presenceSelfQuery(call);

function onVisibility(listener: () => void): () => void {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

const tabVisible = (): boolean => document.visibilityState !== 'hidden';

/**
 * Online now for everyone else (docs/33 §1.1): the signed-in user tracks their own presence topic
 * while the tab is visible and presence_enabled is on. Mounted once, in each web app's shell.
 */
export function usePresenceSelf(): void {
  const userId = useQuery(meQuery).data?.id ?? '';
  const self = useQuery({ ...selfQuery, enabled: userId !== '' });
  const visible = useSyncExternalStore(onVisibility, tabVisible);
  const tracks = userId !== '' && self.data?.enabled === true && visible;
  useEffect(() => {
    if (!tracks) return;
    return trackSelf(supabase, userId);
  }, [tracks, userId]);
}
