import type { CrmInboxListFilter, CrmInboxPreviewKey } from './crm-inbox-api.types';

const all = ['crm', 'inbox'] as const;
const chats = [...all, 'conversations'] as const;

/**
 * THE key factory of the gated inbox. Every read sits under ['crm', 'inbox'], a chat's reads under
 * [..., 'conversations', id], so one event invalidates a chat's state and notes at once. A preview
 * (preview-as) keeps its own root, keyed by the role it shows, so it never mixes with the
 * viewer's own cache.
 */
export const crmInboxKeys = {
  all: (): readonly unknown[] => all,
  lists: (): readonly unknown[] => [...chats, 'list'],
  list: (filter: CrmInboxListFilter): readonly unknown[] => [...chats, 'list', filter],
  /** Under the lists: whatever moves a chat between tabs may also have started it. */
  conversation: (thread: string): readonly unknown[] => [...chats, 'list', 'of', thread],
  team: (): readonly unknown[] => [...all, 'team'],
  chat: (id: string): readonly unknown[] => [...chats, id],
  state: (id: string): readonly unknown[] => [...chats, id, 'state'],
  notes: (id: string): readonly unknown[] => [...chats, id, 'notes'],
  previews: (): readonly unknown[] => [...all, 'preview'],
  previewList: (p: CrmInboxPreviewKey<CrmInboxListFilter>): readonly unknown[] => [
    ...all,
    'preview',
    p.as,
    'list',
    p.of,
  ],
  previewState: (p: CrmInboxPreviewKey<string>): readonly unknown[] => [
    ...all,
    'preview',
    p.as,
    p.of,
    'state',
  ],
  previewNotes: (p: CrmInboxPreviewKey<string>): readonly unknown[] => [
    ...all,
    'preview',
    p.as,
    p.of,
    'notes',
  ],
};
