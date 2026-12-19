import {
  lessonCallDirectionSchema,
  lessonCallRefusalSchema,
  lessonRingStateSchema,
  type LessonCallDirection,
  type LessonCallState,
} from '@ab/schedule';
import { z } from 'zod';
import type { RingButtonView, RingHint, RingLabel, RingStatus } from './lesson-call.types';

const labelSchema = z.enum(['toStudent', 'toTeacher', 'ringing', 'limit']);
const statusSchema = z.enum(['declined', 'missed', 'answered']);
const hintSchema = z.enum(['left', 'tomorrow']);

const BY_DIRECTION = z
  .record(lessonCallDirectionSchema, labelSchema)
  .readonly()
  .decode({ to_student: 'toStudent', to_teacher: 'toTeacher' });

/** A refusal hides the button, except the spent day, which shows the day's limit. */
const REFUSED = z
  .record(lessonCallRefusalSchema, labelSchema.nullable())
  .readonly()
  .decode({
    call_disabled: null,
    call_window_closed: null,
    already_in_room: null,
    daily_limit: 'limit',
  });

const OUTCOME = z
  .record(lessonRingStateSchema, statusSchema.nullable())
  .readonly()
  .decode({
    ringing: null,
    answered: 'answered',
    declined: 'declined',
    missed: 'missed',
    cancelled: null,
  });

const HINT = z
  .record(labelSchema, hintSchema.nullable())
  .readonly()
  .decode({ toStudent: 'left', toTeacher: 'left', ringing: null, limit: 'tomorrow' });

const HINT_COUNT = z
  .record(hintSchema, z.enum(['rings_left', 'daily_max']))
  .readonly()
  .decode({ left: 'rings_left', tomorrow: 'daily_max' });

const HIDDEN: RingButtonView = {
  show: false,
  label: 'toStudent',
  enabled: false,
  status: null,
  hint: null,
};

const isRinging = (s: LessonCallState): boolean => s.last?.state === 'ringing';

function labelOf(s: LessonCallState, direction: LessonCallDirection): RingLabel | null {
  if (isRinging(s)) return 'ringing';
  return s.refusal ? REFUSED[s.refusal] : BY_DIRECTION[direction];
}

function hintOf(s: LessonCallState, label: RingLabel): RingHint | null {
  const key = HINT[label];
  return key ? { key, n: s[HINT_COUNT[key]] } : null;
}

/** What the caller's button shows for the server's answer; undefined (loading) shows nothing. */
export function ringButtonView(
  state: LessonCallState | undefined,
  direction: LessonCallDirection,
): RingButtonView {
  const label = state ? labelOf(state, direction) : null;
  if (!state || !label) return HIDDEN;
  const status: RingStatus | null = state.last ? OUTCOME[state.last.state] : null;
  const enabled = state.can_ring && !isRinging(state);
  return { show: true, label, enabled, status, hint: hintOf(state, label) };
}
