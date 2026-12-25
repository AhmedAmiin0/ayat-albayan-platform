import { automationErrorText as errorText } from '@ab/client-core';
import { automationStateSchema, type PublishProblem } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const w = t.crm.automations;

/** The words of a failed write, or null when there is none. */
export const automationErrorText = (error: unknown): string | null => errorText(error, w);

/** A state's chip tone: on is green, a self-stop asks for a look. */
export const STATE_TONE = z
  .record(automationStateSchema, z.enum(['ok', 'neutral', 'bad']))
  .readonly()
  .decode({ on: 'ok', off: 'neutral', stopped: 'bad' });

export const problemText = (p: PublishProblem): string => w.problems[p.problem];
