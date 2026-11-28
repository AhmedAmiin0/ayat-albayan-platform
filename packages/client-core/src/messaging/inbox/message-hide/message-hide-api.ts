import { messageHideRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { MessageHideCalls } from './message-hide-api.types';

/** Hiding a WhatsApp message from the platform, and showing it again, on one api client. */
export function messageHideCalls(call: Call): MessageHideCalls {
  return {
    hide: (params) => call({ route: messageHideRoutes.hide, params }),
    unhide: (params) => call({ route: messageHideRoutes.unhide, params }),
  };
}
