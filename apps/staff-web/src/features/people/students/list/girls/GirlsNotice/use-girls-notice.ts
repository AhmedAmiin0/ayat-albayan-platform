import { girlsLine, isWomanFilterGone } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { useRef } from 'react';
import { onlyGirls } from '@/features/people/students/list/girls/girls';
import type { GirlsNoticeProps, GirlsNoticeState } from './GirlsNotice.types';

export function useGirlsNotice({ view, answer, onChange }: GirlsNoticeProps): GirlsNoticeState {
  const box = useRef<HTMLDivElement>(null);
  const isFilterOn = view.filters?.woman !== undefined;
  const waiting = girlsLine(answer, { isFilterOn, words: t.genderRule });
  return {
    box,
    waiting,
    isGone: isWomanFilterGone(answer, isFilterOn),
    isHidden: waiting === undefined && !isFilterOn,
    showThem: () => {
      // The pressed button goes away with the line: its place keeps the focus (WCAG 2.4.3).
      box.current?.focus();
      onChange(onlyGirls(view));
    },
  };
}
