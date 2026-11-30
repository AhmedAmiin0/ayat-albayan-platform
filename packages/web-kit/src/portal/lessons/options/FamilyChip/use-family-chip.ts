import { requestChip, type RequestChip } from '@ab/client-core';
import type { Tone } from '@ab/money';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useLessonStatusText } from '@ab/web-kit/lib/settings/lesson-status-text';
import type { FamilyChipProps } from './FamilyChip.types';

/** The family's request outranks the lesson's status. */
const REQUEST_TONE: Readonly<Record<RequestChip, Tone>> = {
  pendingChip: 'act',
  rejectedChip: 'bad',
};
export function useFamilyChip({ lesson }: Pick<FamilyChipProps, 'lesson'>) {
  const status = useLessonStatusText();
  const chip = requestChip(lesson);
  const mark = chip
    ? { tone: REQUEST_TONE[chip], label: t.portal.actions[chip] }
    : status.chip(lesson.status);
  return { mark };
}
