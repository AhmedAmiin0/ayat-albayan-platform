import type { TimeOffCreate } from '@ab/schedule';
import type { TimeOff } from '@ab/shared';
import { t } from '@ab/web-kit';
import { addTimeOff, editTimeOff } from '@/features/people/teachers/api';
import {
  editedTimeOffBody,
  emptyTimeOffDraft,
  shownDraftOf,
  toTimeOffBody,
  type TimeOffDraft,
} from '@/features/people/teachers/time-off/time-off';
import type { DayZones } from '@/features/people/teachers/time-off/time-off.types';

interface Words {
  title: string;
  submit: string;
}

/** What the one form does differently for a new entry and for one that is changed. */
export interface DialogEntry {
  words: Words;
  draft: TimeOffDraft;
  body: (draft: TimeOffDraft) => ReturnType<typeof toTimeOffBody>;
  send: (body: TimeOffCreate) => Promise<TimeOff>;
}

const newEntry = (teacherId: string, { tz }: DayZones): DialogEntry => ({
  words: { title: t.availability.timeOffAdd, submit: t.availability.timeOffAdd },
  draft: emptyTimeOffDraft,
  body: (draft) => toTimeOffBody(draft, tz),
  send: (body) => addTimeOff(teacherId, body),
});

const oldEntry = (off: TimeOff, teacherId: string, zones: DayZones): DialogEntry => ({
  words: { title: t.hr.standIn.web.edit, submit: t.common.save },
  draft: shownDraftOf(off, zones),
  body: (draft) => editedTimeOffBody(off, draft, zones),
  send: (body) => editTimeOff({ id: teacherId, timeOffId: off.id }, body),
});

export const entryOf = (
  off: TimeOff | undefined,
  teacherId: string,
  zones: DayZones,
): DialogEntry => (off ? oldEntry(off, teacherId, zones) : newEntry(teacherId, zones));
