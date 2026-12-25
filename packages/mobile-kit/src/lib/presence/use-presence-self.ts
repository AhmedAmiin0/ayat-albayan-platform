import { presenceSelfQuery, trackSelf } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { call } from '../http/api';
import { supabase } from '../http/supabase';
import { useAppActive } from './use-app-active';

const selfQuery = presenceSelfQuery(call);

/**
 * Online now for everyone else (docs/33 §1.1): the signed-in user tracks their own presence topic
 * while the app is in the foreground and presence_enabled is on; the app going to the background,
 * the sign-out ('' id) or the unmount leaves it. Mounted once, in each app's root layout.
 */
export function usePresenceSelf(profileId: string): void {
  const active = useAppActive();
  const self = useQuery({ ...selfQuery, enabled: profileId !== '' });
  const on = profileId !== '' && active && self.data?.enabled === true;
  useEffect(() => {
    if (!on) return undefined;
    return trackSelf(supabase, profileId);
  }, [on, profileId]);
}
