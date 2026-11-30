import { partChoices } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './LessonParts.types';

export function useLessonParts({ recordings }: Pick<Props, 'recordings'>) {
  const choices = partChoices(recordings, t.lessonFiles);
  const [picked, setPicked] = useState(choices[0]?.value ?? '');
  const shown = choices.find((c) => c.value === picked)?.row;
  return { choices, picked, setPicked, shown };
}
