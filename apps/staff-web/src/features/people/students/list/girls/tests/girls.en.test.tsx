import { mockCall } from '@ab/testing/mock-call';
import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  answerList,
  renderGirlsPage,
} from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL } from '@/features/people/students/list/girls/testing/girls.data';
import { openFilters } from '@/test/open-filters';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const SARA = { ...GIRL, name: 'Sara', teacher_name: 'Omar', man_name: 'Omar' };

describe('the girls who need a woman teacher, English (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('from the line over the list to her row, in English', async () => {
    answerList(mockApi, () => ({ items: [SARA], girls: 1 }));
    renderGirlsPage();
    expect(await screen.findByText('Girls taught by a man now: 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show them' }));
    expect(await screen.findByText('Her teacher now: Omar')).toBeTruthy();
    const act = screen.getByRole('button', { name: 'Choose a woman teacher for Sara' });
    expect(act.textContent).toBe('Choose a woman teacher');
    expect(screen.getByText('5 lessons left')).toBeTruthy();
    openFilters();
    expect(screen.getByRole('checkbox', { name: 'Needs a woman teacher' })).toBeTruthy();
  });

  it('nobody waits, in English', async () => {
    answerList(mockApi, () => ({ items: [], girls: 0 }));
    renderGirlsPage({ filters: { woman: 'needed' } });
    expect(await screen.findByText('No girl is waiting for a woman teacher')).toBeTruthy();
  });

  it('a filter whose rule is off says so in English', async () => {
    answerList(mockApi, () => ({ items: [{ ...SARA, man_name: null }], girls: null }));
    renderGirlsPage({ filters: { woman: 'needed' } });
    expect(
      await screen.findByText('This filter is no longer used. Men and women teach girls now.'),
    ).toBeTruthy();
  });
});
