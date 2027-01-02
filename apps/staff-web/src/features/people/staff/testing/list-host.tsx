import type { StaffCandidate, StaffPage as Page, StaffRow } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { useState } from 'react';
import { StaffPage } from '@/features/people/staff/records';
import type { StaffSearch } from '@/features/people/staff/records/StaffPage';
import { hrRequests, renderHr, type HrRender } from './hr-harness';
import { COORDINATION, pageOf, TEACHING } from './people';

// Tests only: the list with its search held in state, as the router holds it in the URL.

interface HostProps {
  initial: StaffSearch;
  onOpen: (id: string) => void;
}
function ListHost({ initial, onOpen }: HostProps) {
  const [search, setSearch] = useState(initial);
  return <StaffPage search={search} onSearch={setSearch} onOpen={onOpen} />;
}

export interface ListScene extends HrRender {
  search?: StaffSearch;
  /** One page, or what each asked page answers. */
  pages?: StaffRow[] | ((asked: URLSearchParams) => Page);
  /** Who is not on file yet, or a promise that fails. */
  candidates?: StaffCandidate[] | Promise<never>;
  /** What the departments answer, or a promise that fails. */
  departments?: unknown;
}

const DEPARTMENTS = { items: [TEACHING, COORDINATION], without: 0 };
const askedOf = (path: string) => new URL(path, 'http://x').searchParams;

/** The list over these pages, two departments and nobody left to add. Returns what was opened. */
export function openList(api: MockCall, scene: ListScene = {}) {
  const { search = {}, pages = [], candidates = [], departments = DEPARTMENTS, ...rest } = scene;
  const opened: string[] = [];
  api.answer('GET', '/hr/departments', departments);
  api.answer(
    'GET',
    '/hr/staff/candidates',
    Array.isArray(candidates) ? { items: candidates } : candidates,
  );
  api.onRead(({ path }) => {
    if (!/^\/hr\/staff(\?|$)/.test(path)) return undefined;
    return typeof pages === 'function' ? pages(askedOf(path)) : pageOf(pages);
  });
  renderHr(<ListHost initial={search} onOpen={(id) => opened.push(id)} />, rest);
  return opened;
}

/** The filters of every list page asked for, in order. */
export const askedPages = (api: MockCall) =>
  hrRequests(api)
    .filter(({ path }) => /^\/hr\/staff(\?|$)/.test(path))
    .map(({ path }) => Object.fromEntries(askedOf(path)));
