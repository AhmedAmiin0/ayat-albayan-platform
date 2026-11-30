import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { callConfigQuery } from '@/inbox/thread/calls/api/calls-api';
import { useCallsRealtime } from '@/inbox/thread/calls/api/use-calls-realtime';
import { useForeground } from '@/inbox/thread/calls/api/use-foreground';
import type { RtcDeps } from '@/inbox/thread/calls/rtc/media';
import { nativeRtc } from '@/inbox/thread/calls/rtc/native-rtc';
import { CallNotice } from '@/inbox/thread/calls/screen/CallNotice';
import { CallOverlay } from '@/inbox/thread/calls/screen/CallOverlay';
import { CallsContext } from './call-context';
import { useCallSession, type CallSessionApi } from './use-call-session';
import { useCallStart } from './use-call-start';
import { useRingtone } from './use-ringtone';
import { callsOn, ringsHere } from './call-gates';

const rtcDeps = (rtc: RtcDeps | null | undefined): (() => Promise<RtcDeps | null>) =>
  rtc === undefined ? nativeRtc : () => Promise.resolve(rtc);

/** The session's notice, if any (CallOverlay places it inside its Modal while that is up). */
function SessionNotice({ s }: { s: CallSessionApi }) {
  return s.notice ? (
    <CallNotice text={s.notice} action={s.noticeAction} onDismiss={() => s.store.notify(null)} />
  ) : null;
}

interface CallProviderProps {
  children: ReactNode;
  /** A staff tree that may call; false (assistant, signed out) = a plain wrapper, no query. */
  enabled?: boolean;
  /** Teachers never see a family's number. */
  showsPhone?: boolean;
  /** Tests inject fakes; the app uses react-native-webrtc. */
  rtc?: RtcDeps | null;
}

/**
 * WhatsApp voice calls for a signed-in staff tree (docs/28 §5): the config, the realtime nudge,
 * the one call of this device, the incoming ring on any screen (foreground only, no push), the
 * full-screen call and its minimised bar. Dormant (no poll, no subscription) while calls are off.
 */
export function CallProvider({
  children,
  enabled = true,
  showsPhone = true,
  rtc,
}: CallProviderProps) {
  const config = useQuery({ ...callConfigQuery, enabled }).data;
  const live = enabled ? config : undefined;
  const foreground = useForeground();
  const s = useCallSession({ config: live, rtc: rtcDeps(rtc), foreground });
  const { ask, onAsk, ui } = useCallStart(s, live);
  const [silenced, setSilenced] = useState<string | null>(null);
  const on = callsOn(live);
  useCallsRealtime({ enabled: Boolean(live?.enabled), active: foreground });
  useRingtone(on && foreground && ringsHere(s.incoming, silenced));
  const notice = <SessionNotice s={s} />;
  return (
    <CallsContext value={ui}>
      <View style={{ flex: 1 }}>
        {children}
        {on ? (
          <CallOverlay
            s={s}
            showsPhone={showsPhone}
            ask={ask}
            onAsk={onAsk}
            onSilence={setSilenced}
            notice={notice}
          />
        ) : null}
      </View>
    </CallsContext>
  );
}
