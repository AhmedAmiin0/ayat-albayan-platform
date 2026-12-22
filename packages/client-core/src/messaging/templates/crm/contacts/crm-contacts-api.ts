import {
  crmContactsBulkRoutes as bulk,
  crmContactsCatalogRoutes as catalog,
  crmContactsImportRoutes as imports,
  crmContactsReadRoutes as reads,
  crmContactsWriteRoutes as writes,
} from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { CrmContactsCalls, CrmContactsCatalogCalls } from './crm-contacts-api.types';

/** The contacts section's routes (docs/77-crm-contacts-plan Task 5) on one api client. */
export function crmContactsCalls(call: Call): CrmContactsCalls {
  return {
    list: (query) => call({ route: reads.list, query }),
    counts: () => call({ route: reads.counts }),
    people: () => call({ route: reads.people }),
    one: (id) => call({ route: reads.one, params: { id } }),
    create: (body) => call({ route: writes.create, body }),
    edit: ({ id, patch }) => call({ route: writes.edit, params: { id }, body: patch }),
    tag: (params) => call({ route: writes.tag, params }),
    untag: (params) => call({ route: writes.untag, params }),
    value: ({ id, fieldId, value }) =>
      call({ route: writes.value, params: { id, fieldId }, body: { value } }),
    bulkTag: (body) => call({ route: bulk.tag, body }),
    bulkUntag: (body) => call({ route: bulk.untag, body }),
    bulkAssign: (body) => call({ route: bulk.assign, body }),
    bulkList: (body) => call({ route: bulk.list, body }),
    merge: (body) => call({ route: bulk.merge, body }),
  };
}

/** Tags, fields, the caller's saved views and the import wizard. */
export function crmContactsCatalogCalls(call: Call): CrmContactsCatalogCalls {
  return {
    tags: () => call({ route: catalog.tags }),
    addTag: (body) => call({ route: catalog.addTag, body }),
    editTag: ({ id, patch }) => call({ route: catalog.editTag, params: { id }, body: patch }),
    fields: () => call({ route: catalog.fields }),
    addField: (body) => call({ route: catalog.addField, body }),
    editField: ({ id, patch }) => call({ route: catalog.editField, params: { id }, body: patch }),
    views: () => call({ route: catalog.views }),
    addView: (body) => call({ route: catalog.addView, body }),
    renameView: ({ id, patch }) => call({ route: catalog.renameView, params: { id }, body: patch }),
    removeView: (id) => call({ route: catalog.removeView, params: { id } }),
    upload: (body) => call({ route: imports.upload, body }),
    preview: ({ id, patch }) => call({ route: imports.preview, params: { id }, body: patch }),
    run: (id) => call({ route: imports.run, params: { id } }),
    importOne: (id) => call({ route: imports.one, params: { id } }),
  };
}
