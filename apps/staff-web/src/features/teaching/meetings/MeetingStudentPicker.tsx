import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { IconButton, Icon, Ltr, t } from '@ab/web-kit';
import { studentListQuery, StudentSearch } from '@/features/people/students';
import { toggleStudent, type MeetingStudent } from './instant/instant-form';

interface Props {
  picked: readonly MeetingStudent[];
  onPicked: (students: MeetingStudent[]) => void;
}

/** The picked students as chips, each with its own remove button. */
function PickedChips({ picked, onPicked }: Props) {
  if (picked.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {picked.map((s) => (
        <li
          key={s.id}
          className="flex items-center gap-1 rounded-full border border-rule bg-sunk ps-3 text-sm"
        >
          <span>{s.name}</span>
          <IconButton
            label={t.meetings.remove.replace('{name}', s.name)}
            onClick={() => onPicked(toggleStudent(picked, s))}
          >
            <Icon name="x" />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}

/** Loading while a search runs, and the empty line when it found no one. */
function SearchNote({ searching, empty }: { searching: boolean; empty: boolean }) {
  return (
    <>
      {searching && <p className="text-xs text-ink-3">{t.common.loading}</p>}
      {empty && <p className="text-sm text-ink-2">{t.students.empty}</p>}
    </>
  );
}

/** The instant lesson's students: the usual search, each hit a toggle, picks as removable chips. */
export function MeetingStudentPicker({ picked, onPicked }: Props) {
  const [term, setTerm] = useState('');
  const query = useQuery({ ...studentListQuery(term, 1), enabled: term !== '' });
  const items = term ? (query.data?.items ?? []) : [];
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
        <ul className="grid max-h-56 gap-1 overflow-y-auto">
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
