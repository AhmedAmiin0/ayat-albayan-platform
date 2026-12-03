import {
  kindOfStatusParam,
  statusesOfKind,
  statusParamOfKind,
  type StudentListKind,
} from '@ab/shared';
import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';
import { SegmentedControl, t } from '@ab/web-kit';
import type { StatusCounts } from '@/features/people/students/api';

const L = t.studentLists;
const S = t.enums.studentStatus;

const KIND_LABEL: Record<StudentListKind, string> = {
  all: L.all,
  active: L.active,
  trial: L.trial,
  renewal: S.pending_renewal,
  stopped: S.churned,
};

export interface StudentKindSwitchProps {
  /** The list's `status` URL filter as it is («active», «new,trial,pending_subscription» …). */
  status: string | undefined;
  /** Students per status under the other filters; no counts while loading. */
  counts?: StatusCounts | undefined;
  /** The new `status` filter ('' = every status). */
  onChange: (status: string) => void;
}

/** A real count, or none (loading, or an answer of another shape). */
const num = (n: unknown): number | undefined => (typeof n === 'number' ? n : undefined);

/** The sum of these statuses' counts, or none while any is missing. */
function sumOf(
  counts: StatusCounts | undefined,
  statuses: readonly StudentStatus[],
): number | undefined {
  const each = statuses.map((s) => num(counts?.[s]));
  return each.every((n) => n !== undefined)
    ? each.reduce<number>((sum, n) => sum + (n ?? 0), 0)
    : undefined;
}

/** Every status sits in one segment, so the segments add up to «all» (docs/65 DATA-7). */
const SEGMENTS = ['all', 'active', 'trial', 'renewal', 'stopped'] as const;

const kindCount = (counts: StatusCounts | undefined, kind: StudentListKind) =>
  sumOf(counts, kind === 'all' ? STUDENT_STATUSES : statusesOfKind(kind));

/** Uses the same `status` filter as the chips; other status combinations press no segment. */
export function StudentKindSwitch({ status, counts, onChange }: StudentKindSwitchProps) {
  const options = SEGMENTS.map((kind) => ({
    value: kind,
    label: KIND_LABEL[kind],
    count: kindCount(counts, kind),
  }));
  return (
    <SegmentedControl
      label={L.kinds}
      options={options}
      value={kindOfStatusParam(status)}
      onChange={(kind) => onChange(statusParamOfKind(kind) ?? '')}
    />
  );
}
