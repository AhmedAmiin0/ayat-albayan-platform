import type { StaffCandidate } from '@ab/shared';
import { t } from '@ab/web-kit';

/** One candidate: a teacher with a login is one person, so either id names them. */
export const candidateKey = ({ teacher_id, profile_id }: Links): string =>
  teacher_id ?? profile_id ?? '';

type Links = Pick<StaffCandidate, 'teacher_id' | 'profile_id'>;

export const roleText = ({ role }: Pick<StaffCandidate, 'role'>): string => t.activity.roles[role];
