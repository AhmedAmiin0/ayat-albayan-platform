import type { GenderRuleView } from '@ab/settings';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { answerPatch } from '@/test/entries-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import {
  control,
  G,
  openRule,
  RULE_PATH,
  serveRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import {
  aRule,
  findRow,
  hasRow,
  renderValues,
} from '@/features/platform/settings/values/values-test-utils';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
  useNavigate: () => navigate,
}));

const v = t.settingsValues;
const HORIZON = t.settings.bookingHorizonWeeks;
const SAVED = v.savedNamed.replace('{name}', G.name);

/** Turns the rule on again; the server answers with this and serves it from then on. */
async function saveStricter(now: GenderRuleView) {
  apiSend.mockImplementation((method: string, path: string, body: unknown) => {
    if (path !== RULE_PATH) return answerPatch(method, path, body);
    serveRule(apiFetch, () => Promise.resolve(now));
    return Promise.resolve(now);
  });
  renderValues(apiFetch, { rule: { on: false } });
  const box = await openRule(G.menToo);
  fireEvent.click(control(box, G.onlyWomen));
  fireEvent.click(control(box, t.common.save));
  return screen.findByRole('status');
}

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  navigate.mockReset();
});

describe('after the rule is saved (R-OPEN-02, R-OPEN-03)', () => {
  it('«تم حفظ» with the way to the girls whom a man still teaches, and no undo', async () => {
    const note = await saveStricter(aRule({ girls_with_man: 3 }));
    expect(note.textContent).toContain(SAVED);
    expect(within(note).queryByRole('button', { name: v.undo })).toBeNull();
    fireEvent.click(control(note, G.showGirls));
    // No `status` in the address is every kind of student: the page lists all of them.
    expect(navigate).toHaveBeenCalledWith({ to: '/admin/students', search: { woman: 'needed' } });
  });

  it('nobody waits for a woman: the words alone', async () => {
    const note = await saveStricter(aRule());
    expect(note.textContent).toBe(SAVED);
    expect(within(note).queryByRole('button')).toBeNull();
  });

  it('the words stay when another group is opened and the row is gone', async () => {
    const note = await saveStricter(aRule({ girls_with_man: 3 }));
    const nav = screen.getByRole('navigation', { name: v.groupsNav });
    fireEvent.click(
      within(nav).getByRole('tab', { name: new RegExp(t.settings.sections.accounts) }),
    );
    expect(hasRow(G.name)).toBe(false);
    expect(note.isConnected).toBe(true);
    fireEvent.click(control(note, G.showGirls));
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('one message at a time: a value saved afterwards takes its place, and it stays gone', async () => {
    const note = await saveStricter(aRule({ girls_with_man: 3 }));
    const row = await findRow(HORIZON);
    fireEvent.change(within(row).getByLabelText(HORIZON), { target: { value: '8' } });
    fireEvent.click(within(row).getByRole('button', { name: `${t.common.save}: ${HORIZON}` }));
    const undo = await screen.findByRole('button', { name: v.undo });
    expect(note.isConnected).toBe(false);
    fireEvent.click(undo);
    // At once, before the undo's own save has put the next message there.
    expect(screen.queryByText(SAVED)).toBeNull();
    expect(screen.queryByRole('button', { name: G.showGirls })).toBeNull();
  });
});
