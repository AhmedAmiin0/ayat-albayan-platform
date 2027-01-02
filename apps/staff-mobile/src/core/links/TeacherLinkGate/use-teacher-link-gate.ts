import { signOutDevice, useRootGate, type GateStatus } from '@ab/mobile-kit';
import { goHomeFrom } from '@/core/links/link-home';
import { useOpenExternal } from '@/core/links/use-open-external';
import type { TeacherLinkGateProps, TeacherLinkGateView } from './TeacherLinkGate.types';

/** Who may enter a teacher's lesson with a login of their own; the api decides for each lesson. */
const OTHER_STAFF: ReadonlySet<GateStatus> = new Set<GateStatus>(['admin', 'assistant', 'sales']);

type Input = Pick<TeacherLinkGateProps, 'url' | 'staffPage'>;

/** The root layout's own gate: a second one would start at 'booting' and check /auth/me again. */
export function useTeacherLinkGate({ url, staffPage = false }: Input): TeacherLinkGateView {
  const gate = useRootGate();
  const onWeb = staffPage && OTHER_STAFF.has(gate);
  const tabFailed = useOpenExternal(onWeb ? url : null, gate);
  return {
    gate,
    opening: onWeb && tabFailed === null,
    goHome: goHomeFrom(gate),
    signOut: () => void signOutDevice(),
  };
}
