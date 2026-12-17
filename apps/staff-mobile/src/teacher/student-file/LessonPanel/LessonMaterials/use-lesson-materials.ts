import {
  lastHeldOf,
  materialLessonKindSchema,
  materialLessons,
  pickedMaterial,
  teacherPanelLessonsQueryOptions,
  type MaterialLesson,
  type MaterialLessonKind,
} from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { call, locale, t, useClockCycle } from '@ab/mobile-kit';
import type { LessonMaterialsProps, LessonMaterialsView } from './LessonMaterials.types';

const r = t.teacherLessonPanel.resources;
const WORD = z
  .record(materialLessonKindSchema, z.string())
  .readonly()
  .decode({ next: r.nextLesson, last: r.lastLesson });
const FIELDS = { weekday: 'short', day: 'numeric', month: 'short' } as const;

/** The lessons her materials may go to: the next (the default) or the last held one. */
export function useLessonMaterials(p: LessonMaterialsProps): LessonMaterialsView {
  const cycle = useClockCycle();
  const [kind, setKind] = useState<MaterialLessonKind>('next');
  const lessons = useQuery(teacherPanelLessonsQueryOptions(call, p.serverNow));
  const choices = materialLessons(p.next, lastHeldOf(lessons.data, p.studentId, p.serverNow));
  const when = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, FIELDS);
  const optionOf = (c: MaterialLesson) => ({
    value: c.kind,
    label: WORD[c.kind].replace('{time}', when(c.startsAt)),
  });
  return {
    options: choices.map(optionOf),
    picked: pickedMaterial(choices, kind),
    pick: setKind,
    label: r.forLesson,
  };
}
