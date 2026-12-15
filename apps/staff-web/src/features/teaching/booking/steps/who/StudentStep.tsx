import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Ltr, t } from '@ab/web-kit';
import { studentListQuery } from '@/features/people/students/api';
import { StudentSearch } from '@/features/people/students/list/StudentSearch';
import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';
import { canAddGuest, pickedOthers } from '@/features/teaching/booking/draft/draft.families';
import type { GuestPick, GuestRow } from '@/features/teaching/booking/draft/family.types';
import { OtherFamilyPick } from '@/features/teaching/booking/steps/who/OtherFamilyPick';
import { SearchResult } from '@/features/teaching/booking/steps/who/SearchResult';

export interface StudentStepProps {
  /** The student the wizard opened for; null when it opened without one. */
  primary: PickedStudent | null;
  /** The primary's siblings (same guardian): tick them for a group lesson. */
  siblings: readonly StudentRef[];
  picked: readonly PickedStudent[];
  onPicked: (students: PickedStudent[]) => void;
  /** Reopens the wizard for another student (their profile carries tz, program, siblings). */
  onOpenStudent: (id: string) => void;
  /** A makeup is for one student: no siblings to tick, no other family to add. */
  single?: boolean;
  /** The guardian of each picked student of another family. */
  guests: readonly GuestPick[];
  /** The first family's WhatsApp number: a found student on it is a sibling, not another family. */
  familyPhone: string | null;
  /** Adds a found student of another family to the group lesson. */
  onAddGuest: (row: GuestRow) => void;
  onRemove: (id: string) => void;
}

const asPicked = (s: StudentRef): PickedStudent => ({ id: s.id, name: s.name, code: s.code });

/**
 * Step 1 (R-SCH-06): the student, plus siblings or students of other families for a group lesson,
 * or search for someone else.
 */
export function StudentStep(props: StudentStepProps) {
  const { primary, siblings: all, picked, onPicked, onOpenStudent, single = false } = props;
  const siblings = single ? [] : all;
  const group = !single && primary !== null;
  const [term, setTerm] = useState('');
  // A cached unfiltered list must not show up as «results» before anything was searched.
  const query = useQuery({ ...studentListQuery(term, 1), enabled: term !== '' });
  const results = term ? query : { isFetching: false, data: undefined };
  const isPicked = (id: string) => picked.some((s) => s.id === id);
  const toggle = (s: StudentRef) =>
    onPicked(isPicked(s.id) ? picked.filter((p) => p.id !== s.id) : [...picked, asPicked(s)]);

  return (
    <div className="grid gap-6">
      {primary && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">{t.booking.studentsPicked}</legend>
          <label className="flex min-h-11 items-center gap-2.5">
            <input type="checkbox" checked disabled className="size-4 accent-[var(--lapis)]" />
            <span className="font-semibold">{primary.name}</span>
            {primary.code && <Ltr className="text-xs text-ink-3">{primary.code}</Ltr>}
          </label>
          {siblings.map((s) => (
            <label key={s.id} className="flex min-h-11 items-center gap-2.5">
              <input
                type="checkbox"
                checked={isPicked(s.id)}
                onChange={() => toggle(s)}
                className="size-4 accent-[var(--lapis)]"
              />
              <span>{s.name}</span>
              {s.code && <Ltr className="text-xs text-ink-3">{s.code}</Ltr>}
            </label>
          ))}
          {siblings.length > 0 && <p className="text-xs text-ink-3">{t.students.siblings}</p>}
          {pickedOthers({ students: picked, guests: props.guests }).map((other) => (
            <OtherFamilyPick
              key={other.student.id}
              pick={other}
              onRemove={() => props.onRemove(other.student.id)}
            />
          ))}
        </fieldset>
      )}
      <section className="grid gap-2.5">
        <h3 className="text-sm font-semibold">{t.booking.pickStudents}</h3>
        <StudentSearch initial="" onSearch={setTerm} live />
        {group && <p className="text-xs text-ink-3">{t.booking.groupHint}</p>}
        {results.isFetching && <p className="text-xs text-ink-3">{t.common.loading}</p>}
        {results.data?.items.length === 0 && (
          <p className="text-sm text-ink-2">{t.students.empty}</p>
        )}
        {results.data && results.data.items.length > 0 && (
          <ul className="grid gap-1">
            {results.data.items.map((s) => (
              <li key={s.id}>
                <SearchResult
                  row={s}
                  onOpen={() => onOpenStudent(s.id)}
                  onAdd={group && canAddGuest(s, props) ? () => props.onAddGuest(s) : undefined}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
