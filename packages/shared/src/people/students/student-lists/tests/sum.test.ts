import { describe, expect, it } from 'vitest';
import { STUDENT_STATUSES } from '@ab/catalog';
import { boardStudents } from '../../board-students';
import {
  countByKind,
  CURRENT_LIST_KINDS,
  statusesOfKind,
  STUDENT_LIST_KINDS,
  type StudentKindCounts,
  type StudentListKind,
} from '../student-lists';

const everyStatus = STUDENT_STATUSES.map((status) => ({ status }));
const sumOfKinds = (counts: StudentKindCounts, kinds: readonly StudentListKind[]) =>
  kinds.reduce((n, kind) => (kind === 'all' ? n : n + counts[kind]), 0);

describe('student tabs add up to «الكل» (docs/65 DATA-7, T-DATA-3)', () => {
  it('every status belongs to exactly one kind', () => {
    const named = STUDENT_LIST_KINDS.flatMap((kind) =>
      kind === 'all' ? [] : statusesOfKind(kind),
    );
    expect([...named].sort()).toEqual([...STUDENT_STATUSES].sort());
  });

  it('the kinds sum to «الكل» for a list of every status', () => {
    const counts = countByKind(everyStatus);
    expect(sumOfKinds(counts, STUDENT_LIST_KINDS)).toBe(counts.all);
  });

  it('a list of current students sums without «stopped», which stays empty there', () => {
    const counts = countByKind(boardStudents(everyStatus, 'all'));
    expect(counts.stopped).toBe(0);
    expect(sumOfKinds(counts, CURRENT_LIST_KINDS)).toBe(counts.all);
    expect(CURRENT_LIST_KINDS).toEqual(['active', 'trial', 'renewal', 'all']);
  });

  it('an expired student is counted under «renewal», not left out', () => {
    expect(countByKind([{ status: 'expired' }])).toMatchObject({ renewal: 1, all: 1 });
  });
});
