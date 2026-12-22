import type {
  CrmBulkAssign,
  CrmBulkList,
  CrmBulkResult,
  CrmBulkTag,
  CrmContactCounts,
  CrmContactPeople,
  CrmContactCreate,
  CrmContactDetail,
  CrmContactEdit,
  CrmContactListQuery,
  CrmContactPage,
  CrmField,
  CrmFieldCreate,
  CrmFieldPatch,
  CrmFields,
  CrmImport,
  CrmImportSettings,
  CrmImportUpload,
  CrmMerge,
  CrmSavedView,
  CrmSavedViewCreate,
  CrmSavedViews,
  CrmTag,
  CrmTagCreate,
  CrmTagPatch,
  CrmTags,
} from '@ab/shared';

/** A list's filters: the query without the page cursor (the pager walks it). */
export type CrmContactListFilter = Omit<CrmContactListQuery, 'cursor'>;

/** One contact, one of its tags or fields. */
export interface CrmContactTagAsk {
  id: string;
  tagId: string;
}
export interface CrmContactValueAsk {
  id: string;
  fieldId: string;
  value: string | null;
}
export interface CrmPatchAsk<T> {
  id: string;
  patch: T;
}

export interface CrmContactsCalls {
  list: (q: CrmContactListFilter & { cursor?: string | undefined }) => Promise<CrmContactPage>;
  counts: () => Promise<CrmContactCounts>;
  people: () => Promise<CrmContactPeople>;
  one: (id: string) => Promise<CrmContactDetail>;
  create: (body: CrmContactCreate) => Promise<CrmContactDetail>;
  edit: (ask: CrmPatchAsk<CrmContactEdit>) => Promise<CrmContactDetail>;
  tag: (ask: CrmContactTagAsk) => Promise<void>;
  untag: (ask: CrmContactTagAsk) => Promise<void>;
  value: (ask: CrmContactValueAsk) => Promise<void>;
  bulkTag: (body: CrmBulkTag) => Promise<CrmBulkResult>;
  bulkUntag: (body: CrmBulkTag) => Promise<CrmBulkResult>;
  bulkAssign: (body: CrmBulkAssign) => Promise<CrmBulkResult>;
  bulkList: (body: CrmBulkList) => Promise<CrmBulkResult>;
  merge: (body: CrmMerge) => Promise<CrmBulkResult>;
}

export interface CrmContactsCatalogCalls {
  tags: () => Promise<CrmTags>;
  addTag: (body: CrmTagCreate) => Promise<CrmTag>;
  editTag: (ask: CrmPatchAsk<CrmTagPatch>) => Promise<CrmTag>;
  fields: () => Promise<CrmFields>;
  addField: (body: CrmFieldCreate) => Promise<CrmField>;
  editField: (ask: CrmPatchAsk<CrmFieldPatch>) => Promise<CrmField>;
  views: () => Promise<CrmSavedViews>;
  addView: (body: CrmSavedViewCreate) => Promise<CrmSavedView>;
  renameView: (ask: CrmPatchAsk<{ name: string }>) => Promise<CrmSavedView>;
  removeView: (id: string) => Promise<void>;
  upload: (body: CrmImportUpload) => Promise<CrmImport>;
  preview: (ask: CrmPatchAsk<CrmImportSettings>) => Promise<CrmImport>;
  run: (id: string) => Promise<CrmImport>;
  importOne: (id: string) => Promise<CrmImport>;
}

/** useQuery's options of one read (plain: client-core has no react-query). */
export interface CrmContactsQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  staleTime: number;
}

/** useMutation's options, with the keys to invalidate once it settles. */
export interface CrmContactsMutation<I, O> {
  mutationFn: (input: I) => Promise<O>;
  staleKeys: (input: I) => (readonly unknown[])[];
}
