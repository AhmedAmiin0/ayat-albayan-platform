import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { threadKeySchema } from '../thread-ref';
import { saveNumberAnswerSchema } from './save-number.schemas';

/** Makes the number of a chat the academy started a lead; sends nothing to it (R-LEAD-01). */
export const saveNumberRoutes = {
  /**
   * 200; 400 invalid_phone; 403 save_number_forbidden unless the base role is admin or sales;
   * 404 and 409 with a saveNumberErrorSchema code.
   */
  save: defineRoute({
    method: 'POST',
    path: '/threads/:phone/lead',
    params: z.object({ phone: threadKeySchema }),
    response: saveNumberAnswerSchema,
    permissions: ['inbox.read'],
    tags: ['inbox'],
  }),
};
