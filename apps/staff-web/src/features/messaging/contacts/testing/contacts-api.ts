import type { CrmContactRow, CrmField, CrmSavedView, CrmTag } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { COUNTS, NOW } from './contacts-fixture';

// Tests only: the contacts reads answered on a mock call(), as the list page asks them.

export interface ListAnswers {
  /** null: the list is left to the test's own onRead. */
  rows?: CrmContactRow[] | null;
  next?: string | null;
  tags?: CrmTag[];
  fields?: CrmField[];
  views?: CrmSavedView[];
}

const NONE: Required<ListAnswers> = { rows: [], next: null, tags: [], fields: [], views: [] };

export function answerList(api: MockCall, given: ListAnswers = {}) {
  const g = { ...NONE, ...given };
  if (g.rows !== null) {
    api.answer('GET', '/crm/contacts', { items: g.rows, next_cursor: g.next, server_now: NOW });
  }
  api.answer('GET', '/crm/contacts/counts', COUNTS);
  api.answer('GET', '/crm/tags', { items: g.tags });
  api.answer('GET', '/crm/fields', { items: g.fields });
  api.answer('GET', '/crm/contact-views', { items: g.views });
}

/** Every /crm/ request the page made, as `METHOD path`. */
export const crmCalls = (api: MockCall): string[] =>
  api
    .requests()
    .filter((r) => r.path.startsWith('/crm/'))
    .map((r) => `${r.method} ${r.path}`);
