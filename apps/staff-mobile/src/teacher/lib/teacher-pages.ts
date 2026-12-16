import {
  teacherGateOpen,
  teacherPageOn,
  withPublicDefaults,
  type TeacherGate,
  type TeacherPage,
} from '@ab/settings';
import { usePermissions, type Can } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { publicConfigQuery, usePublicConfig } from '@/core/lib/query/public-config';
import type { TeacherRouteGate } from './teacher-pages.types';

// Teacher page switches are UI only; the admin, sales and assistant trees never read them.

/** The teacher's meetings follow the meetings.* keys (docs/72 Part 7 item 8): either start button. */
export const meetingsOpen = (can: Can): boolean => can('meetings.instant') || can('meetings.write');

/** For tabs, rows and buttons: the registry default (off) until GET /settings/public answers. */
export function useTeacherPageOn(): (page: TeacherPage) => boolean {
  const config = usePublicConfig();
  return (page) => teacherPageOn(config, page);
}

export function useTeacherGateOpen(): (gate: TeacherGate) => boolean {
  const config = usePublicConfig();
  return (gate) => teacherGateOpen(config, gate);
}

export type TeacherGateState = 'loading' | 'error' | 'open' | 'closed';

const UNANSWERED = { pending: 'loading', error: 'error' } as const;

/**
 * For a route guard: 'loading' until the settings answer, so an open page never bounces; 'error'
 * when they cannot be read (offline never sends the teacher away silently). `retry` refetches.
 */
interface GateAnswer { state: TeacherGateState; retry: () => void }

export function useTeacherGateState(gate: TeacherRouteGate): GateAnswer {
  const config = useQuery(publicConfigQuery);
  const can = usePermissions();
  const retry = () => void config.refetch();
  // /auth/me has answered before the teacher tree shows (useMeReady): no loading state here.
  if (gate === 'meetings') return { state: meetingsOpen(can) ? 'open' : 'closed', retry };
  if (config.status !== 'success') return { state: UNANSWERED[config.status], retry };
  const open = teacherGateOpen(withPublicDefaults(config.data), gate);
  return { state: open ? 'open' : 'closed', retry };
}
