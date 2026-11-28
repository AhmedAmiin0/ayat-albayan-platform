import { crmWebhookRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { CrmWebhookCalls } from './crm-webhook-api.types';

/** The CRM webhook registration, on one api client. */
export function crmWebhookCalls(call: Call): CrmWebhookCalls {
  return {
    register: () => call({ route: crmWebhookRoutes.register }),
  };
}
