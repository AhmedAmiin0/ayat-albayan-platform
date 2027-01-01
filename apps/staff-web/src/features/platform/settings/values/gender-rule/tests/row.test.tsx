import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import {
  changeName,
  G,
  RULE_PATH,
  serveRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import {
  aRule,
  findRow,
  renderValues,
} from '@/features/platform/settings/values/values-test-utils';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const v = t.settingsValues;
const button = { name: /./ };

afterEach(() => apiFetch.mockReset());

describe('the row «من يدرّس الطالبات؟» on the page «القيم» (R-OPEN-03)', () => {
  it.each([
    [true, G.onlyWomen, G.hint],
    [false, G.menToo, G.looserBooking],
  ])('rule on: %s — the first row says the answer in plain text', async (on, answer, hint) => {
    renderValues(apiFetch, { rule: { on } });
    const row = await findRow(G.name);
    expect(screen.getAllByRole('rowheader')[0]).toBe(within(row).getByRole('rowheader'));
    expect(screen.getAllByRole('rowheader')).toHaveLength(7);
    const [value, usual] = await within(row).findAllByRole('cell');
    await waitFor(() => expect(value?.textContent).toBe(answer));
    expect(usual?.textContent).toBe(G.menToo);
    expect(within(row).getByText(hint)).toBeTruthy();
    for (const word of [v.on, v.off, v.tags.modified])
      expect(within(row).queryByText(word)).toBeNull();
    expect(within(row).queryByRole('switch')).toBeNull();
  });

  it('«غيّر» is its one button: no menu, no description to edit', async () => {
    renderValues(apiFetch);
    const row = await findRow(G.name);
    const change = await within(row).findByRole('button', { name: changeName(G.onlyWomen) });
    expect(within(row).getAllByRole('button', button)).toEqual([change]);
    expect(change.textContent).toBe(G.change);
    expect(change.getAttribute('aria-haspopup')).toBe('dialog');
    expect(within(row).getAllByText(G.onlyWomen)).toHaveLength(1);
  });

  it('says who changed it last like the other rows, and «لم تُعدَّل بعد» before', async () => {
    renderValues(apiFetch, { rule: { changed: { at: '2026-10-05T10:00:00Z', by: 'منى' } } });
    const row = await findRow(G.name);
    expect(await within(row).findByText('منى')).toBeTruthy();
    expect(within(row).queryByText(v.never)).toBeNull();
  });

  it('never changed: «لم تُعدَّل بعد»', async () => {
    renderValues(apiFetch);
    expect(await within(await findRow(G.name)).findByText(v.never)).toBeTruthy();
  });

  it('who may not change it reads the value and who may, with no button', async () => {
    renderValues(apiFetch, { rule: { may_change: false } });
    const row = await findRow(G.name);
    expect(await within(row).findByText(G.holder)).toBeTruthy();
    expect(within(row).getByText(G.onlyWomen)).toBeTruthy();
    expect(within(row).queryByRole('button', button)).toBeNull();
  });

  it('while it is read the row is busy and claims nothing', async () => {
    renderValues(apiFetch);
    serveRule(apiFetch, () => new Promise(() => undefined));
    const row = await findRow(G.name);
    expect(row.getAttribute('aria-busy')).toBe('true');
    for (const word of [G.onlyWomen, G.menToo, G.holder, v.never])
      expect(within(row).queryByText(word)).toBeNull();
    expect(within(row).queryByRole('button', button)).toBeNull();
  });

  it('a failed read says so in the row, and «أعد المحاولة» reads it again', async () => {
    renderValues(apiFetch);
    serveRule(apiFetch, () => Promise.reject(new Error('down')));
    const row = await findRow(G.name);
    expect((await within(row).findByRole('alert')).textContent).toContain(v.loadError);
    expect(row.getAttribute('aria-busy')).toBeNull();
    serveRule(apiFetch, () => Promise.resolve(aRule()));
    fireEvent.click(within(row).getByRole('button', { name: v.retry }));
    expect(await within(row).findByText(G.onlyWomen)).toBeTruthy();
    await waitFor(() => expect(within(row).queryByRole('alert')).toBeNull());
  });

  it('a search finds it under the name of its group', async () => {
    renderValues(apiFetch, { search: { q: G.name } });
    const row = await findRow(G.name);
    expect(within(row).getByText(t.settings.sections.schedule)).toBeTruthy();
    expect(await within(row).findByText(G.onlyWomen)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith(RULE_PATH);
  });
});
