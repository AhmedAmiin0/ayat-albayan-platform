import {
  lessonCallDirectionSchema,
  lessonCallRefusalSchema,
  lessonRingStateSchema,
  type LessonCallDirection,
  type LessonCallState,
} from '@ab/schedule';
import { z } from 'zod';
import type { RingButtonView, RingLabel, RingStatus } from './lesson-call.types';

const labelSchema = z.enum(['toStudent', 'toTeacher', 'ringing', 'limit']);
const statusSchema = z.enum(['declined', 'missed', 'answered']);

const BY_DIRECTION = z
  .record(lessonCallDirectionSchema, labelSchema)
  .readonly()
  .decode({ to_student: 'toStudent', to_teacher: 'toTeacher' });

/** A refusal hides the button, except the spent day, which shows «rang twice today». */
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

const HIDDEN: RingButtonView = { show: false, label: 'toStudent', enabled: false, status: null };

const isRinging = (s: LessonCallState): boolean => s.last?.state === 'ringing';

function labelOf(s: LessonCallState, direction: LessonCallDirection): RingLabel | null {
  if (isRinging(s)) return 'ringing';
  return s.refusal ? REFUSED[s.refusal] : BY_DIRECTION[direction];
}

/** What the caller's button shows for the server's answer; undefined (loading) shows nothing. */
export function ringButtonView(
  state: LessonCallState | undefined,
  direction: LessonCallDirection,
): RingButtonView {
  const label = state ? labelOf(state, direction) : null;
  if (!state || !label) return HIDDEN;
  const status: RingStatus | null = state.last ? OUTCOME[state.last.state] : null;
  return { show: true, label, enabled: state.can_ring && !isRinging(state), status };
}
