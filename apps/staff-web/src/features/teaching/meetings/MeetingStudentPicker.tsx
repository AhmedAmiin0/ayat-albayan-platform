import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Ltr, t } from '@ab/web-kit';
import { studentListQuery, StudentSearch } from '@/features/people/students';
import { toggleStudent, type MeetingStudent } from './instant/instant-form';
import { SearchNote } from './SearchNote';
import { PickedChips } from './PickedChips';

// The dialog body is the one scroller (docs/66 section 1), so a search shows a few results, as
// StudentPicker does, and a longer list asks for a narrower term.
const SHOWN = 6;

interface Props {
  picked: readonly MeetingStudent[];
  onPicked: (students: MeetingStudent[]) => void;
}

/** The instant lesson's students: the usual search, each hit a toggle, picks as removable chips. */
export function MeetingStudentPicker({ picked, onPicked }: Props) {
  const [term, setTerm] = useState('');
  const query = useQuery({ ...studentListQuery(term, 1), enabled: term !== '' });
  const items = term ? (query.data?.items.slice(0, SHOWN) ?? []) : [];
  const isPicked = (id: string) => picked.some((s) => s.id === id);
  return (
    <section className="grid gap-2.5" aria-label={t.meetings.students}>
      <h3 className="text-sm font-semibold">{t.meetings.students}</h3>
      <PickedChips picked={picked} onPicked={onPicked} />
      <StudentSearch initial="" onSearch={setTerm} live />
      <SearchNote
        searching={term !== '' && query.isFetching}
        empty={term !== '' && Boolean(query.data) && items.length === 0}
      />
      {items.length > 0 && (
        <ul className="grid gap-1">
          {items.map((s) => (
            <li key={s.id}>
              <label className="flex min-h-11 items-center gap-2.5 rounded-md px-2.5 hover:bg-sunk">
                <input
                  type="checkbox"
                  checked={isPicked(s.id)}
                  onChange={() => {
                    const { id, name, code, program } = s;
                    onPicked(toggleStudent(picked, { id, name, code, program }));
                  }}
                  className="size-4 accent-[var(--lapis)]"
                />
                <span className="font-semibold">{s.name}</span>
                {s.code && <Ltr className="text-xs text-ink-3">{s.code}</Ltr>}
                <span className="text-xs text-ink-3">{s.guardian_name}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
