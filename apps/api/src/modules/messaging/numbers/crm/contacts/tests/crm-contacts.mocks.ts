// The contacts' repo mocks for the HTTP tests (test-only); every read answers «nothing».
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import { vi, type Mock } from 'vitest';
import type { ChatListsRepo } from '@/modules/messaging/chat-lists';
import type {
  CrmContactPartsRepo,
  CrmContactsRepo,
  CrmContactWritesRepo,
  CrmFieldsRepo,
  CrmImportRowsRepo,
  CrmImportsRepo,
  CrmTagsRepo,
  CrmViewsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';

type Fn = (...args: never[]) => unknown;
type Methods<T> = { [K in keyof T as T[K] extends Fn ? K : never]: T[K] };
/** Every method of a repo as a typed mock: `impls` give the defaults, the rest answer undefined. */
type Mocked<T> = { [K in keyof Methods<T>]: Mock<Extract<Methods<T>[K], Fn>> };

function mockRepo<T>(names: readonly (keyof Methods<T>)[], impls: Partial<Methods<T>>): Mocked<T> {
  const implOf = (n: keyof Methods<T>): Fn | undefined => {
    const impl: unknown = impls[n];
    return typeof impl === 'function' ? (impl as Fn) : undefined;
  };
  const entries = names.map((n) => [n, vi.fn(implOf(n))] as const);
  return Object.fromEntries(entries) as unknown as Mocked<T>;
}

const answer =
  <V>(value: V) =>
  () =>
    Promise.resolve(value);
const none = () => Promise.resolve([]);
const nobody = answer(null);

const contactRepos = () => ({
  contacts: mockRepo<CrmContactsRepo>(
    [
      ...(['visible', 'page', 'counts', 'contact', 'students', 'leadStatus'] as const),
      ...(['names', 'owners', 'people'] as const),
    ],
    {
      ...{ visible: none, page: none, students: none, leadStatus: nobody, people: none },
      ...{ names: answer(new Map()), owners: answer(new Set()) },
    },
  ),
  parts: mockRepo<CrmContactPartsRepo>(
    ['phones', 'handles', 'tagIds', 'values', 'chats', 'notes', 'ownedByOthers'],
    {
      ...{ phones: answer(new Map()), handles: none, tagIds: none },
      ...{ values: none, chats: none, notes: none, ownedByOthers: answer(new Set()) },
    },
  ),
  writes: mockRepo<CrmContactWritesRepo>(
    [
      ...(['create', 'rename', 'addHandle', 'removeHandle', 'handleOwners'] as const),
      ...(['phoneTaken', 'tag', 'untag', 'setValue', 'assign', 'merge'] as const),
    ],
    {
      ...{ rename: answer(true), addHandle: answer('added'), removeHandle: answer(true) },
      ...{ handleOwners: none, phoneTaken: answer(false), tag: none, untag: none },
      ...{ setValue: answer(true), assign: answer(new Set()), merge: answer('merged') },
    },
  ),
});

const catalogRepos = () => ({
  tags: mockRepo<CrmTagsRepo>(['all', 'one', 'live', 'create', 'createMany', 'update'], {
    ...{ all: none, one: nobody, live: answer(new Set()), createMany: none, update: nobody },
  }),
  fields: mockRepo<CrmFieldsRepo>(['all', 'one', 'create', 'update'], {
    ...{ all: none, one: nobody, update: nobody },
  }),
  views: mockRepo<CrmViewsRepo>(['mine', 'create', 'rename', 'remove'], {
    ...{ mine: none, rename: nobody, remove: answer(false) },
  }),
  lists: mockRepo<ChatListsRepo>(['one', 'addMany'], {
    ...{ one: nobody, addMany: answer('added' as const) },
  }),
});

const importRepos = () => ({
  imports: mockRepo<CrmImportsRepo>(
    ['create', 'one', 'preview', 'start', 'fail', 'running', 'apply', 'finish', 'match', 'turns'],
    {
      ...{ one: nobody, preview: nobody, start: nobody, running: none, apply: none },
      ...{ finish: answer({}), match: answer(new Set()), turns: none },
    },
  ),
  importRows: mockRepo<CrmImportRowsRepo>(['all', 'first', 'repeated', 'hold'], {
    ...{ all: none, first: none, repeated: answer(0) },
  }),
});

/** Today's inbox repo, for the switch combinations. */
const inboxRepo = () => ({
  ...{ page: vi.fn(none), team: vi.fn(none), queue: vi.fn(nobody) },
  ...{ seers: vi.fn(answer(new Set())), phoneOf: vi.fn(nobody) },
  ...{ names: vi.fn(answer(new Map())), chats: vi.fn(answer(new Map())) },
  staff: vi.fn(answer(new Set())),
});

export function contactMocks() {
  return {
    ...contactRepos(),
    ...catalogRepos(),
    ...importRepos(),
    inbox: inboxRepo(),
    audit: { record: vi.fn() },
    push: { notifyProfiles: vi.fn() },
    settings: { all: vi.fn((): Promise<AcademySettings> => Promise.resolve(SETTING_DEFAULTS)) },
  };
}
export type ContactMocks = ReturnType<typeof contactMocks>;
