import { askOf, type CallTarget, type CallsUi, type PermissionAsk } from '@ab/client-core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { callErrorText } from '@/features/messaging/calls/api/call-error';
import { callConfigQuery, callPermissionQuery } from '@/features/messaging/calls/api/calls-api';
import { useCallsRealtime } from '@/features/messaging/calls/api/use-calls-realtime';
import { browserRtc, type RtcDeps } from '@/features/messaging/calls/rtc/media';
import { type CallSessionApi, useCallSession } from '@/features/messaging/calls/state/use-call-session';
import { useRingtone } from '@/features/messaging/calls/state/use-ringtone';
import type { StartDeps } from './CallProvider.types';

/** Plays the family's voice on the provider's <audio> (the device's output). */
function playOn(el: HTMLAudioElement | null, stream: MediaStream): void {
  if (el) el.srcObject = stream;
}

const rtcOf = (rtc: RtcDeps | null | undefined): RtcDeps | null =>
  rtc === undefined ? browserRtc() : rtc;

/** Asks for the family's call permission first when WhatsApp needs it, else rings at once. */
async function startCall({ client, s, setAsk }: StartDeps, target: CallTarget): Promise<void> {
  try {
    const p = await client.query(callPermissionQuery(target.phone));
    const sheet = askOf(target.phone, p);
    if (sheet) setAsk(sheet);
    else s.store.begin(target);
  } catch (e) {
    s.store.notify(callErrorText(e));
  }
}

/** A call rings unless the user silenced that very ring. */
const isRinging = (s: CallSessionApi, silenced: string | null): boolean =>
  !!s.incoming && s.incoming.id !== silenced;

export function useCallProvider(rtc: RtcDeps | null | undefined) {
  const client = useQueryClient();
  const config = useQuery(callConfigQuery).data;
  const audio = useRef<HTMLAudioElement>(null);
  const play = (stream: MediaStream) => playOn(audio.current, stream);
  const s = useCallSession({ config, rtc: rtcOf(rtc), play });
  const [ask, setAsk] = useState<PermissionAsk | null>(null);
  const [sent, setSent] = useState(false);
  const [silenced, setSilenced] = useState<string | null>(null);
  const enabled = config?.enabled === true;
  useCallsRealtime(enabled);
  const on = enabled && config.canCall;
  const ringing = on && isRinging(s, silenced);
  useRingtone(ringing);

  const begin = (target: CallTarget) => {
    void startCall({ client, s, setAsk }, target);
  };
  const ui: CallsUi | null = config ? { config, busy: s.session !== null, call: begin } : null;
  const onAsk = (next: 'closed' | 'sent') => {
    setAsk(null);
    setSent(next === 'sent');
  };
  return { s, ui, on, audio, ask, onAsk, sent, setSent, setSilenced };
}
