import type { CrmImportDraft } from './import-rows.types';

/** The keys that find a person: its phone and each handle with its channel. */
export const planKeys = (draft: Pick<CrmImportDraft, 'phone' | 'handles'>): string[] => [
  ...(draft.phone === null ? [] : [`phone:${draft.phone}`]),
  ...draft.handles.map((h) => `${h.channel}:${h.handle}`),
];
