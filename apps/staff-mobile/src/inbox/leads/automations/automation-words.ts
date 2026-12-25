import { automationErrorText as errorText } from '@ab/client-core';
import { t } from '@ab/mobile-kit';

/** The words of a failed write; no answer at all reads as offline. */
export const automationErrorText = (error: unknown): string | null =>
  errorText(error, t.crm.automations);
