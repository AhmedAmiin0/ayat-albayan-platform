import { askOf, type CallTarget, type CallsUi, type PermissionAsk } from '@ab/client-core';
import type { CallConfigView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t } from '@ab/mobile-kit';
import { callErrorText } from '@/inbox/thread/calls/api/call-error';
import { callPermissionQuery } from '@/inbox/thread/calls/api/calls-api';
import type { CallSessionApi } from './use-call-session';

/**
 * The calls UI the context hands out while calls are live (null otherwise). Starting a call runs
 * the permission check first and opens its ask sheet, or the session begins.
 */
export function useCallStart(s: CallSessionApi, live: CallConfigView | undefined) {
  const client = useQueryClient();
  const [ask, setAsk] = useState<PermissionAsk | null>(null);
  // A second tap while the permission check runs does nothing (one call, one peer, one microphone).
  const starting = useRef(false);
  const call = async (target: CallTarget) => {
    if (starting.current || s.store.currentSession()) return;
    starting.current = true;
    try {
      const p = await client.query(callPermissionQuery(target.phone));
      const sheet = askOf(target.phone, p);
      if (sheet) setAsk(sheet);
      else s.store.begin(target);
    } catch (e) {
      s.store.notify(callErrorText(e));
    } finally {
      starting.current = false;
    }
  };
  const onAsk = (next: 'closed' | 'sent') => {
    setAsk(null);
    if (next === 'sent') s.store.notify(t.calls.permission.requestSent);
  };
  const ui: CallsUi | null = live
    ? { config: live, busy: s.session !== null, call: (target) => void call(target) }
    : null;
  return { ask, onAsk, ui };
}
