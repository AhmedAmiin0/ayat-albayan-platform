import type { Conflict } from '@ab/schedule';
import { useId, useState } from 'react';
import { Button, ButtonRow, t, useClock, useViewerTz } from '@ab/web-kit';
import { revealOnMount } from '@/lib/dom/mount-refs';
import { ConflictLines } from './ConflictLines';
import { ConflictHead } from './ConflictHead';
import { ReasonField } from './ReasonField';

export interface ConflictNoticeProps {
  conflicts: readonly Conflict[];
  /** The teacher's zone, for their clock on availability / time-off lines. */
  teacherTz?: string;
  onChangeSlot: () => void;
  /** Override reason (R-SCH-04) is stored on the clashing lessons; absent means never. */
  onOverride?: ((reason: string) => void) | undefined;
  busy?: boolean;
  /** An edit's existing reason pre-fills the override reason. */
  initialReason?: string;
  /** Wording for the caller's own action (an edit saves, a booking books). */
  labels?: { override: string; reason: string };
  /** Who a `student_busy` clash is about, by student id: the line names them. */
  studentNames?: Readonly<Record<string, string>>;
}

/** A blank reason is refused here: the API rejects one too. */
function useOverrideReason(
  initial: string | undefined,
  onOverride: ConflictNoticeProps['onOverride'],
) {
  const [reason, setReason] = useState(initial ?? '');
  const [missing, setMissing] = useState(false);
  const change = (next: string) => {
    setReason(next);
    setMissing(false);
  };
  const submit = () => {
    if (reason.trim()) onOverride?.(reason.trim());
    else setMissing(true);
  };
  return { reason, missing, change, submit };
}

/**
 * 409 `conflict` (R-SCH-04, issue B3): every clash in Arabic, then the two ways out: pick another
 * slot (the strong button), or go ahead anyway with a reason (quiet). The reason is required (the
 * API rejects a blank one). Always stacked: it sits in a 460px drawer as well as a wide page.
 */
export function ConflictNotice(p: ConflictNoticeProps) {
  const tz = useViewerTz();
  const clock = { ...useClock(), tz };
  const { conflicts, teacherTz, onChangeSlot, onOverride, busy = false } = p;
  const labels = p.labels ?? { override: t.booking.override, reason: t.booking.overrideReason };
  const titleId = useId();
  const { reason, missing, change, submit } = useOverrideReason(p.initialReason, onOverride);

  return (
    <section
      ref={revealOnMount}
      aria-labelledby={titleId}
      className="grid gap-3 rounded-md bg-danger-soft px-4 py-3.5 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--cinnabar)_35%,transparent)]"
    >
      <ConflictHead titleId={titleId} tz={tz} />
      <ConflictLines
        conflicts={conflicts}
        studentNames={p.studentNames}
        clock={clock}
        teacherTz={teacherTz}
      />
      <div className="grid gap-3 border-t border-rule pt-3">
        {onOverride && (
          <ReasonField label={labels.reason} reason={reason} missing={missing} onChange={change} />
        )}
        <ButtonRow>
          <Button type="button" onClick={onChangeSlot}>
            {t.booking.changeSlot}
          </Button>
          {onOverride && (
            <Button type="button" variant="secondary" disabled={busy} onClick={submit}>
              {labels.override}
            </Button>
          )}
        </ButtonRow>
      </div>
    </section>
  );
}
