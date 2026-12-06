import type { TimeEditMode } from '@ab/schedule';
import type { ReactNode } from 'react';
import { DURATIONS } from '@ab/catalog';
import { clockOf, clockTime, wallInstant } from '@ab/time';
import {
  Field,
  Select,
  tzCity,
  t,
  ClockOptions,
  clockDir,
  type Clock,
  useClock,
  useViewerTz,
} from '@ab/web-kit';
import { validLength } from './edit-time';
import { lengthText } from './edit-time-text';
import { EditTimeDay } from './EditTimeDay';

export interface FieldState {
  date: string;
  time: string;
  durationMin: number;
}

export interface EditTimeFieldsProps {
  mode: TimeEditMode;
  /** The teacher's zone: the day and the time are picked on their clock. */
  tz: string;
  value: FieldState;
  onChange: (patch: Partial<FieldState>) => void;
  /** Start times on offer (edit-time.ts timesFor). */
  times: readonly string[];
  /** Move: today and the next six days. */
  days: readonly string[];
  /** The reason field, bound to the form. */
  children: ReactNode;
}

/** The four bookable lengths; a migrated lesson's odd one (40) stays so the select is honest. */
const lengths = (current: number): number[] =>
  DURATIONS.some((d) => d === current)
    ? [...DURATIONS]
    : [...DURATIONS, current].sort((a, b) => a - b);

interface HintInput {
  /** The picker's zone (the teacher's) and the viewer's. */
  tz: string;
  viewer: string;
  date: string;
  time: string;
}

/** Shown only when the teacher-clock time reads differently for the viewer. */
function viewerHint(p: HintInput, clock: Clock): string | undefined {
  if (p.tz === p.viewer) return undefined;
  const at = wallInstant(p.date, p.time, p.tz);
  // Compared as 24 h keys; shown in the viewer's cycle.
  if (clockTime(at, p.viewer) === p.time) return undefined;
  return t.lessons.timeEdit.viewerEquiv.replace('{time}', clockOf(at, { ...clock, tz: p.viewer }));
}

/** All picked, none typed (R-SCH-11); odd lengths flagged. */
export function EditTimeFields(props: EditTimeFieldsProps) {
  const { mode, tz, value, onChange, times, days, children } = props;
  const clock = useClock();
  const viewer = useViewerTz();
  const move = mode === 'move';
  const lengthError = validLength(value.durationMin) ? undefined : t.lessons.timeEdit.pickLength;
  const onDate = (date: string) => onChange({ date });
  return (
    <div className="grid gap-4">
      <EditTimeDay move={move} days={days} date={value.date} onDate={onDate} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.lessons.timeEdit.time.replace('{city}', tzCity(tz) ?? tz)} hint={viewerHint({ tz, viewer, date: value.date, time: value.time }, clock)}>
          {(p) => (
            <Select
              {...p}
              dir={clockDir(clock)}
              value={value.time}
              onChange={(e) => onChange({ time: e.target.value })}
            >
              <ClockOptions times={times} />
            </Select>
          )}
        </Field>
        <Field label={t.lessons.timeEdit.duration} error={lengthError}>
          {(p) => (
            <Select
              {...p}
              value={value.durationMin}
              onChange={(e) => onChange({ durationMin: Number(e.target.value) })}
            >
              {lengths(value.durationMin).map((d) => (
                <option key={d} value={d}>{lengthText(d)}</option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {children}
    </div>
  );
}
