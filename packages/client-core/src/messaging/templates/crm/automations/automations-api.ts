import { crmAutomationRoutes as routes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { AutomationsCalls } from './automations-api.types';

/** The automations section's routes on one api client. */
export function automationsCalls(call: Call): AutomationsCalls {
  return {
    list: () => call({ route: routes.list }),
    create: (body) => call({ route: routes.create, body }),
    read: (id) => call({ route: routes.read, params: { id } }),
    save: ({ id, body }) => call({ route: routes.save, params: { id }, body }),
    publish: ({ id, body }) => call({ route: routes.publish, params: { id }, body }),
    setState: ({ id, body }) => call({ route: routes.setState, params: { id }, body }),
    test: ({ id, body }) => call({ route: routes.test, params: { id }, body }),
    runs: ({ id, query }) => call({ route: routes.runs, params: { id }, query }),
    contactOpen: (contactId) => call({ route: routes.contactOpen, params: { contactId } }),
    contactStop: (contactId) => call({ route: routes.contactStop, params: { contactId } }),
  };
}
