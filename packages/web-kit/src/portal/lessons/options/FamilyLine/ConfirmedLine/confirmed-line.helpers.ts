import { confirmedLine } from '@ab/client-core';
import { firstName } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './ConfirmedLine.types';

/** The family's confirmed line, or null while there is nothing to confirm. */
export const confirmedText = ({ lesson, student, now }: Props): string | null =>
  confirmedLine(lesson, now)
    ? t.portal.actions.confirmedLine.replace('{student}', firstName(student.name))
    : null;
