import type { PermissionAsk } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { RtcDeps } from '@/features/messaging/calls/rtc/media';
import type { CallSessionApi } from '@/features/messaging/calls/state/use-call-session';

export interface CallProviderProps {
  children: ReactNode;
  /** Teachers never see a family's number: an unnamed caller shows as unknown for them. */
  showsPhone?: boolean;
  /** Tests inject fakes; the app uses the browser's WebRTC. */
  rtc?: RtcDeps | null;
}

export interface StartDeps {
  client: QueryClient;
  s: CallSessionApi;
  setAsk: (ask: PermissionAsk) => void;
}
