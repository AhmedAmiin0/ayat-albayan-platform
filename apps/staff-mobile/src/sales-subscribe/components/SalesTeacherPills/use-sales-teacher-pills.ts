import { nobodyPicked, teacherFieldHint, teacherWithTag } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { useState } from 'react';
import type { SalesTeacherPillsProps } from './SalesTeacherPills.types';

/** More teachers than this: a search narrows the pills (the picked one always stays). */
const SEARCH_FROM = 8;

export function useSalesTeacherPills({ teachers = [], teacherId }: SalesTeacherPillsProps['pick']) {
  const [q, setQ] = useState('');
  const words = t.genderRule;
  const shown = teachers.filter((x) => x.id === teacherId || x.name.includes(q.trim()));
  // «none» only while nothing is set: leaving it never removes a teacher (no teacherId is sent).
  const nobody = nobodyPicked(teachers, { words, none: t.salesMoney.teacherNone });
  const none = teacherId === '' ? [{ value: '', label: nobody }] : [];
  const pills = shown.map((card) => ({
    value: card.id,
    label: teacherWithTag({ name: card.name, card, words }),
  }));
  return {
    items: [...none, ...pills],
    rule: teacherFieldHint(teachers, words),
    onSearch: teachers.length > SEARCH_FROM ? setQ : undefined,
  };
}
