import { useRef, useState, type KeyboardEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useMaximize } from '@ab/web-kit/classroom/stage/use-maximize';

const S = t.classroom.stage;

/** The stage's maximise state, its keyboard toggle and whether the people strip shows. */
export function useStageScreen() {
  const box = useRef<HTMLDivElement>(null);
  const max = useMaximize(box);
  const [pip, setPip] = useState(true);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    max.toggle();
  };

  return {
    box,
    maximized: max.maximized,
    toggle: max.toggle,
    name: max.maximized ? S.minimize : S.maximize,
    onKey,
    pip,
    togglePip: () => setPip(!pip),
  };
}
