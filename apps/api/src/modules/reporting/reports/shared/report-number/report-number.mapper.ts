import { packageSlot, type SlotPackage } from '@/modules/reporting/report-pdf';

interface NumberParts {
  /** R-LES-03: the student's completed lessons, kept for a student with no package. */
  sequence: ReadonlyMap<string, number>;
  /** v_package_lessons.n: the lesson's place among the student's consuming lessons. */
  inPackage: ReadonlyMap<string, number>;
  packages: ReadonlyMap<string, readonly SlotPackage[]>;
}

/**
 * The number the report form shows beside the package size: the lesson's place inside its
 * package (packageSlot, the same rule as the PDF and the package balance), so «lesson n of total»
 * matches the student file. A student without a package keeps the completed-lesson sequence.
 */
export function lessonNumbersOf(p: NumberParts): Map<string, number> {
  const out = new Map(p.sequence);
  for (const [id, n] of p.inPackage) {
    const slot = packageSlot(n, p.packages.get(id) ?? []);
    if (slot) out.set(id, slot.position);
  }
  return out;
}

export const SLOT_COLUMNS =
  'id, student_id, lessons_total, lessons_used_before, lessons_used_at_stop, starts_on, created_at';

/** A subscriptions row as packageSlot reads it. */
export function slotOf(p: {
  id: string;
  lessons_total: number;
  lessons_used_before: number;
  lessons_used_at_stop: number | null;
  starts_on: string;
  created_at: string;
}): SlotPackage {
  return {
    id: p.id,
    lessonsTotal: p.lessons_total,
    lessonsUsedBefore: p.lessons_used_before,
    lessonsUsedAtStop: p.lessons_used_at_stop,
    startsOn: p.starts_on,
    createdAt: p.created_at,
  };
}
