import { Button } from '@ab/mobile-kit';
import { Note } from '@/more';
import { JuzPickerSheet } from '@/teacher/report/v2/picker/JuzPickerSheet';
import type { JuzPartsProps } from './JuzParts.types';
import { JuzPartRow } from './JuzPartRow';
import { useJuzParts } from './use-juz-parts';

/** A track's whole-juz parts, each graded or removed like a surah part, and the juz sheet. */
export function JuzParts(p: JuzPartsProps) {
  const s = useJuzParts(p);
  return (
    <>
      {s.views.map((view) => (
        <JuzPartRow
          key={view.index}
          view={view}
          locked={p.s.locked}
          onGrade={(grade) => s.grade(view, grade)}
          onRemove={() => s.remove(view)}
        />
      ))}
      {s.canAdd ? <Button variant="secondary" label={s.v2.addJuz} onPress={s.open} /> : null}
      {s.full ? <Note>{s.full}</Note> : null}
      {s.picking ? <JuzPickerSheet {...s.sheet} /> : null}
    </>
  );
}
