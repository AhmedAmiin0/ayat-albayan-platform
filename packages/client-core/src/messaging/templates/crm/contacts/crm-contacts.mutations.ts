import { crmContactsKeys as keys } from './crm-contacts.keys';
import type { CrmContactsCalls, CrmContactsCatalogCalls } from './crm-contacts-api.types';
import type {
  CrmContactsCatalogMutations,
  CrmContactsMutations,
} from './crm-contacts-mutations.types';

type Keys = (readonly unknown[])[];

const people = (): Keys => [keys.lists(), keys.counts()];
const person = (id: string): Keys => [...people(), keys.one(id)];
const many = (ids: readonly string[]): Keys => [...people(), ...ids.map((id) => keys.one(id))];
const tagged = (ids: readonly string[]): Keys => [...many(ids), keys.tags()];

/** The writes on contacts as useMutation options; each names what it makes stale. */
export function crmContactsMutations(calls: CrmContactsCalls): CrmContactsMutations {
  return {
    create: { mutationFn: calls.create, staleKeys: people },
    edit: { mutationFn: calls.edit, staleKeys: ({ id }) => person(id) },
    tag: { mutationFn: calls.tag, staleKeys: ({ id }) => tagged([id]) },
    untag: { mutationFn: calls.untag, staleKeys: ({ id }) => tagged([id]) },
    value: { mutationFn: calls.value, staleKeys: ({ id }) => person(id) },
    bulkTag: { mutationFn: calls.bulkTag, staleKeys: ({ ids }) => tagged(ids) },
    bulkUntag: { mutationFn: calls.bulkUntag, staleKeys: ({ ids }) => tagged(ids) },
    bulkAssign: { mutationFn: calls.bulkAssign, staleKeys: ({ ids }) => many(ids) },
    bulkList: { mutationFn: calls.bulkList, staleKeys: ({ ids }) => many(ids) },
    merge: {
      mutationFn: calls.merge,
      staleKeys: ({ kept_id, merged_id }) => many([kept_id, merged_id]),
    },
  };
}

/** Tags, fields, views and the import; a renamed or archived tag repaints every list. */
export function crmContactsCatalogMutations(
  calls: CrmContactsCatalogCalls,
): CrmContactsCatalogMutations {
  const tags = (): Keys => [keys.tags(), keys.lists()];
  const fields = (): Keys => [keys.fields(), keys.all()];
  const views = (): Keys => [keys.views()];
  return {
    addTag: { mutationFn: calls.addTag, staleKeys: tags },
    editTag: { mutationFn: calls.editTag, staleKeys: tags },
    addField: { mutationFn: calls.addField, staleKeys: fields },
    editField: { mutationFn: calls.editField, staleKeys: fields },
    addView: { mutationFn: calls.addView, staleKeys: views },
    renameView: { mutationFn: calls.renameView, staleKeys: views },
    removeView: { mutationFn: calls.removeView, staleKeys: views },
    upload: { mutationFn: calls.upload, staleKeys: () => [keys.imports()] },
    preview: { mutationFn: calls.preview, staleKeys: ({ id }) => [keys.import(id)] },
    run: { mutationFn: calls.run, staleKeys: (id) => [keys.import(id)] },
  };
}
