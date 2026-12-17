import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { lastHeldOf, materialLessons, pickedMaterial } from './teacher-panel';
import { teacherPanelLessonsQueryOptions } from './teacher-panel.query-options';
import { materialLessonKindSchema, type MaterialLessonKind } from './teacher-panel.schemas';
import type {
  MaterialLesson,
  MaterialLessonsInput,
  MaterialLessonsView,
} from './teacher-panel.types';

const WORD_OF = z
  .record(materialLessonKindSchema, z.enum(['nextLesson', 'lastLesson']))
  .readonly()
  .decode({ next: 'nextLesson', last: 'lastLesson' });

/** Where her materials may go, on web and phone: the next lesson (the default) or the last held. */
export function useMaterialLessons(input: MaterialLessonsInput): MaterialLessonsView {
  const { words, when } = input;
  const [kind, setKind] = useState<MaterialLessonKind>('next');
  const lessons = useQuery(teacherPanelLessonsQueryOptions(input.call, input.serverNow));
  const held = lastHeldOf(lessons.data, input.studentId, input.serverNow);
  const choices = materialLessons(input.next, held);
  const optionOf = (c: MaterialLesson) => ({
    value: c.kind,
    label: words[WORD_OF[c.kind]].replace('{time}', when(c.startsAt)),
  });
  return {
    options: choices.map(optionOf),
    picked: pickedMaterial(choices, kind),
    pick: setKind,
    label: words.forLesson,
  };
}
