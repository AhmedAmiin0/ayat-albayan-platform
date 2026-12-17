import { useRef, useState, type KeyboardEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useMaximize } from '@ab/web-kit/classroom/stage/use-maximize';

const S = t.classroom.stage;
const ACTIVATES = new Set(['Enter', ' ']);

export function useStageScreen() {
  const box = useRef<HTMLDivElement>(null);
  const max = useMaximize(box);
  const [pip, setPip] = useState(true);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!ACTIVATES.has(e.key)) return;
    e.preventDefault();
    max.toggle();
  };
  const togglePip = () => setPip(!pip);
  const name = max.maximized ? S.minimize : S.maximize;
  const pipLabel = pip ? S.hideStrip : S.showStrip;
  return { box, max, pip, name, pipLabel, onKey, togglePip };
}
