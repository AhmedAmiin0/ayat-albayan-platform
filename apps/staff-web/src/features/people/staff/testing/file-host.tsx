import type { StaffCandidate, StaffEnding, StaffFile, StaffPapers } from '@ab/shared';
import { aContract, aPaper, aPaperKind, aStaffMember } from '@ab/shared/testing';
import type { MockCall, SeenCall } from '@ab/testing/mock-call';
import { screen, within } from '@testing-library/react';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { StaffFilePage } from '@/features/people/staff/records';
import type { StaffFileTab } from '@/features/people/staff/records/StaffFilePage';
import { hrRequests, renderHr, type HrRender } from './hr-harness';
import { COORDINATION, HUDA, IN_SALES, NOURA, pageOf, TEACHING } from './people';

// Tests only: one person's file, its tab held in state as the router holds it in the URL.

/** What the server holds; a test changes it to play the write or somebody else. */
export interface FileScene extends HrRender {
  tab?: StaffFileTab;
  file?: StaffFile;
  papers?: StaffPapers;
  ending?: StaffEnding;
  /** Who has an account and no file; nobody unless given. */
  candidates?: StaffCandidate[];
  /** Told once the page has left a file that was deleted. */
  onRemoved?: () => void;
}
export type FileStore = Required<Pick<FileScene, 'file' | 'papers' | 'ending'>>;

export const CONTRACT = aContract().fixed('2026-01-04', '2027-01-03').endingIn(12).build();
/** Somebody whose row holds the name itself: in sales, with a manager of their own. */
export const PERSON: StaffFile = aStaffMember()
  .named(NOURA.id, NOURA.name)
  .unlinked(IN_SALES)
  .in({ id: TEACHING.id, name: TEACHING.name })
  .under({ id: HUDA.id, name: HUDA.name, avatar_url: null })
  .contracts(CONTRACT)
  .file();

const kindOf = (key: Parameters<typeof aPaperKind>[0], missing = false) => {
  const { id, name_ar, name_en } = aPaperKind(key).build();
  return { id, key: key ?? null, name_ar, name_en, missing };
};
export const KINDS = [kindOf('contract'), kindOf('identity'), kindOf('ijazah', true)];
export const IDENTITY = aPaper().until('2027-01-20', 15).build();
export const PAPERS: StaffPapers = { papers: [IDENTITY], kinds: KINDS };

const NOTHING_OPEN: StaffEnding = { teacher_id: null, profile_id: null, open: [] };

const READS: Readonly<Record<string, (store: FileStore) => unknown>> = {
  '': ({ file }) => file,
  '/papers': ({ papers }) => papers,
  '/ending': ({ ending }) => ending,
};
const FILE_PATH = /^\/hr\/staff\/f4[^/]+(\/papers|\/ending)?$/;

const answerOf = (store: FileStore) => (request: SeenCall) => {
  const match = FILE_PATH.exec(request.path);
  return match ? READS[match[1] ?? '']?.(store) : undefined;
};

interface HostProps {
  id: string;
  initial: StaffFileTab;
  onRemoved: () => void;
}
function FileHost({ id, initial, onRemoved }: HostProps) {
  const [tab, setTab] = useState<StaffFileTab | null>(initial);
  if (tab === null) return null;
  /** The router keeps its promise once the next page is there and this one has left. */
  const leave = (): Promise<void> => {
    flushSync(() => setTab(null));
    onRemoved();
    return Promise.resolve();
  };
  return <StaffFilePage id={id} tab={tab} onTab={setTab} onRemoved={leave} />;
}
const stay = (): void => undefined;

/** The file over this store, which every read answers from as it stands then. */
export function openFile(api: MockCall, scene: FileScene = {}): FileStore {
  const { tab = 'data', file = PERSON, papers = PAPERS, ending = NOTHING_OPEN, ...rest } = scene;
  const { candidates = [], onRemoved = stay, ...render } = rest;
  const store: FileStore = { file, papers, ending };
  api.answer('GET', '/hr/departments', { items: [TEACHING, COORDINATION], without: 0 });
  api.answer('GET', '/hr/staff', pageOf([HUDA, NOURA]));
  api.answer('GET', '/hr/staff/candidates', { items: candidates });
  api.onRead(answerOf(store));
  renderHr(<FileHost id={file.id} initial={tab} onRemoved={onRemoved} />, render);
  return store;
}

export const fileTitle = (name = PERSON.name) => screen.findByRole('heading', { level: 1, name });
export const button = (name: string | RegExp) => screen.getByRole('button', { name });
export const dialogOf = (name: string | RegExp) => within(screen.getByRole('dialog', { name }));

/** The module's requests as «METHOD path», without the lists the forms choose from. */
export const askedOf = (api: MockCall) =>
  hrRequests(api).map(({ method, path }) => `${method} ${path}`);
export const sentOf = (api: MockCall) =>
  api.writes().map(({ method, path, body }) => ({ method, path, body }));
