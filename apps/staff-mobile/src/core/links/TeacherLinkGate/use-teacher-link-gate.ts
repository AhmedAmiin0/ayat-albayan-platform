import { signOutDevice, useRootGate } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import type { TeacherLinkGateView } from './TeacherLinkGate.types';

/** The root layout's own gate: a second one would start at 'booting' and check /auth/me again. */
export function useTeacherLinkGate(): TeacherLinkGateView {
  const gate = useRootGate();
  return { gate, goHome: goHomeFrom(gate), signOut: () => void signOutDevice() };
}
