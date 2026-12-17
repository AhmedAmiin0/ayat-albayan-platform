import type { LessonOption } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';

export const A = t.portal.actions;

export const VARIANT: Readonly<Record<LessonOption, 'primary' | 'secondary' | 'ghost'>> = {
  confirm: 'primary',
  request: 'secondary',
  withdraw: 'secondary',
  decline: 'ghost',
};
