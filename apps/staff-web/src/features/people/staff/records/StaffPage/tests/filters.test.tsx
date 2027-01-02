import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { askedPages, openList } from '@/features/people/staff/testing/list-host';
import { HUDA, NOURA, pageOf, TEACHING } from '@/features/people/staff/testing/people';
import { closeFilters, openFilters } from '@/test/open-filters';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const L = t.hr.list;
const counted = () => ({
  ...pageOf([HUDA, NOURA]),
  counts: { working: 11, papers_ending: 2, papers_waiting: 3, away_today: 1 },
});
const last = () => askedPages(mockApi).at(-1);
const quick = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const choose = (panel: HTMLElement, label: string, value: string) =>
  fireEvent.change(within(panel).getByRole('combobox', { name: label }), { target: { value } });

describe('finding people in the staff list', () => {
  it('a search goes to the server once the typing stops', async () => {
    openList(mockApi, { pages: counted });
    await screen.findByRole('link', { name: HUDA.name });
    const box = screen.getByRole('searchbox', { name: L.search });
    fireEvent.change(box, { target: { value: 'هد' } });
    fireEvent.change(box, { target: { value: 'هدى' } });
    await waitFor(() => expect(last()).toEqual({ q: 'هدى' }));
    expect(askedPages(mockApi)).toEqual([{}, { q: 'هدى' }]);
  });

  it('a quick chip shows its count, turns its filter on, and off again', async () => {
    openList(mockApi, { pages: counted });
    await screen.findByRole('link', { name: HUDA.name });
    expect(quick(L.quick.papers).textContent).toContain('2');
    expect(quick(L.quick.away).textContent).toContain('1');
    fireEvent.click(quick(L.quick.papers));
    await waitFor(() => expect(last()).toEqual({ papers: 'ending' }));
    expect(quick(L.quick.papers).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(quick(L.quick.papers));
    await waitFor(() => expect(quick(L.quick.papers).getAttribute('aria-pressed')).toBe('false'));
    fireEvent.click(quick(L.quick.away));
    await waitFor(() => expect(last()).toEqual({ state: 'away' }));
  });

  it('whose paper waits is one press away, with how many they are', async () => {
    openList(mockApi, { pages: counted });
    await screen.findByRole('link', { name: HUDA.name });
    expect(quick(L.quick.waiting).textContent).toContain('3');
    fireEvent.click(quick(L.quick.waiting));
    await waitFor(() => expect(last()).toEqual({ papers: 'waiting' }));
    expect(quick(L.quick.waiting).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(quick(L.quick.waiting));
    await waitFor(() => expect(quick(L.quick.waiting).getAttribute('aria-pressed')).toBe('false'));
  });

  it('the panel filters by state, department and papers, each with its own chip', async () => {
    openList(mockApi, { pages: counted });
    await screen.findByRole('link', { name: HUDA.name });
    const panel = openFilters();
    choose(panel, L.filters.state, 'left');
    choose(panel, L.filters.department, TEACHING.id);
    choose(panel, L.filters.papers, 'past_keep');
    closeFilters();
    await waitFor(() =>
      expect(last()).toEqual({ state: 'left', department: TEACHING.id, papers: 'past_keep' }),
    );
    const chip = `${L.filters.department}: ${TEACHING.name}`;
    fireEvent.click(
      screen.getByRole('button', { name: t.table.removeFilter.replace('{filter}', chip) }),
    );
    await waitFor(() => expect(last()).toEqual({ state: 'left', papers: 'past_keep' }));
  });

  it('nobody matches: the filters stay, so they can be taken off', async () => {
    openList(mockApi, { search: { department: 'none' }, pages: [] });
    expect(await screen.findByText(L.noMatch)).toBeTruthy();
    expect(askedPages(mockApi)).toEqual([{ department: 'none' }]);
    fireEvent.click(screen.getByRole('button', { name: t.table.clearAll }));
    await waitFor(() => expect(last()).toEqual({}));
  });

  it('a department of a link stays shown and can be taken off, with no right to its name', async () => {
    openList(mockApi, {
      keys: ['staff.papers'],
      search: { department: TEACHING.id },
      pages: [HUDA],
    });
    await screen.findByRole('link', { name: HUDA.name });
    const chip = `${L.filters.department}: ${L.filters.someDepartment}`;
    const panel = openFilters();
    const field = within(panel).getByRole<HTMLSelectElement>('combobox', {
      name: L.filters.department,
    });
    expect(field.value).toBe(TEACHING.id);
    closeFilters();
    fireEvent.click(
      screen.getByRole('button', { name: t.table.removeFilter.replace('{filter}', chip) }),
    );
    await waitFor(() => expect(last()).toEqual({}));
  });

  it('nobody’s department needs no name, and without a filter there is no such field', async () => {
    openList(mockApi, { keys: ['staff.papers'], search: { department: 'none' }, pages: [HUDA] });
    await screen.findByRole('link', { name: HUDA.name });
    const chip = `${L.filters.department}: ${L.noDepartment}`;
    fireEvent.click(
      screen.getByRole('button', { name: t.table.removeFilter.replace('{filter}', chip) }),
    );
    await waitFor(() => expect(last()).toEqual({}));
    const panel = openFilters();
    expect(within(panel).queryByRole('combobox', { name: L.filters.department })).toBeNull();
  });

  it('a filter the caller has no right to is neither offered nor sent', async () => {
    openList(mockApi, {
      keys: ['staff.read'],
      search: { papers: 'missing', state: 'away' },
      pages: [aStaffMember().row()],
    });
    await screen.findByRole('link', { name: HUDA.name });
    expect(askedPages(mockApi)).toEqual([{}]);
    const panel = openFilters();
    expect(within(panel).queryByRole('combobox', { name: L.filters.papers })).toBeNull();
    expect(within(panel).queryByRole('option', { name: t.hr.staff.listStates.away })).toBeNull();
  });
});
