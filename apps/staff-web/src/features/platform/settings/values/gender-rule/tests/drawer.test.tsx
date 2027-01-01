import type { GenderRuleView } from '@ab/settings';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import {
  changeName,
  control,
  G,
  lines,
  openRule,
  picked,
  RULE_PATH,
  serveRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import { aRule, renderValues } from '@/features/platform/settings/values/values-test-utils';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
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
  useNavigate: () => vi.fn(),
}));

const v = t.settingsValues;
const HERS = G.stricterGirls.replace('{n}', '4');
const SAVED = v.savedNamed.replace('{name}', G.name);

/** The server takes the save: what it answers, it also serves from then on. */
const saves = (now: GenderRuleView) =>
  apiSend.mockImplementation(() => {
    serveRule(apiFetch, () => Promise.resolve(now));
    return Promise.resolve(now);
  });

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('the drawer of «من يدرّس الطالبات؟» (R-OPEN-03)', () => {
  it('opens with the saved answer picked, the last change at its foot, and rests', async () => {
    renderValues(apiFetch, {
      rule: { girls_with_man: 4, changed: { at: '2026-10-05T10:00:00Z', by: 'منى' } },
    });
    const box = await openRule();
    expect(picked(box)).toEqual([G.onlyWomen]);
    expect(within(box).getByRole('group', { name: G.name })).toBeTruthy();
    expect(lines(box)).toEqual([HERS]);
    const lastChange = t.config.changedBy.replace('{name}', 'منى').replace('{at}', '.+');
    expect(within(box).getByText(new RegExp(`^${lastChange}$`))).toBeTruthy();
    expect(control(box, t.common.save).disabled).toBe(true);
    expect(control(box, v.undo).disabled).toBe(true);
    for (const word of [v.resetDefault, v.restorePrevious, v.describe.menu, v.sheet.dev])
      expect(within(box).queryByText(word)).toBeNull();
  });

  it('never changed: its foot says so', async () => {
    renderValues(apiFetch);
    expect(within(await openRule()).getByText(v.never)).toBeTruthy();
  });

  it('another answer says what changes, wakes «حفظ», and «تراجع» takes it back', async () => {
    renderValues(apiFetch, { rule: { girls_with_man: 4 } });
    const box = await openRule();
    fireEvent.click(control(box, G.menToo));
    expect(picked(box)).toEqual([G.menToo]);
    expect(lines(box)).toEqual([G.looserBooking, G.looserFilter]);
    expect(within(box).getByRole('list').closest('[aria-live="polite"]')).not.toBeNull();
    expect(control(box, t.common.save).disabled).toBe(false);
    fireEvent.click(control(box, v.undo));
    expect(picked(box)).toEqual([G.onlyWomen]);
    expect(control(box, t.common.save).disabled).toBe(true);
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('is no draft of the page: nothing unsaved is counted while an answer is only picked', async () => {
    renderValues(apiFetch);
    fireEvent.click(control(await openRule(), G.menToo));
    expect(screen.queryByText(new RegExp(v.unsaved.one))).toBeNull();
    expect(screen.queryByText(v.unsavedRow)).toBeNull();
  });

  it('the stricter answer is saved at once; the drawer closes and the row says it', async () => {
    saves(aRule());
    renderValues(apiFetch, { rule: { on: false } });
    const box = await openRule(G.menToo);
    fireEvent.click(control(box, G.onlyWomen));
    expect(lines(box)).toEqual([G.hint]);
    fireEvent.click(control(box, t.common.save));
    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(apiSend.mock.calls).toEqual([
      ['PUT', RULE_PATH, { on: true, seen: false, confirmed: false }],
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    const change = await screen.findByRole('button', { name: changeName(G.onlyWomen) });
    await waitFor(() => expect(document.activeElement).toBe(change));
  });

  it('while it is being saved both buttons rest and the answers stay', async () => {
    apiSend.mockImplementation(() => new Promise(() => undefined));
    renderValues(apiFetch, { rule: { on: false } });
    const box = await openRule(G.menToo);
    fireEvent.click(control(box, G.onlyWomen));
    fireEvent.click(control(box, t.common.save));
    await waitFor(() => expect(control(box, v.saving).disabled).toBe(true));
    expect(control(box, v.undo).disabled).toBe(true);
    fireEvent.click(control(box, G.menToo));
    expect(picked(box)).toEqual([G.onlyWomen]);
  });

  it('while it is being saved it stays open, so a refusal is read', async () => {
    let refuse: (why: Error) => void = () => undefined;
    apiSend.mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    renderValues(apiFetch, { rule: { on: false } });
    const box = await openRule(G.menToo);
    fireEvent.click(control(box, G.onlyWomen));
    fireEvent.click(control(box, t.common.save));
    await waitFor(() => expect(control(box, v.saving).disabled).toBe(true));
    fireEvent.click(control(box, t.common.close));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    refuse(new Error('offline'));
    expect((await within(box).findByRole('alert')).textContent).toBe(v.saveError);
    fireEvent.click(control(box, t.common.close));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Escape closes it, an answer that was only picked is gone, and «غيّر» has the focus', async () => {
    renderValues(apiFetch);
    const box = await openRule();
    fireEvent.click(control(box, G.menToo));
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    const change = screen.getByRole('button', { name: changeName(G.onlyWomen) });
    expect(document.activeElement).toBe(change);
    fireEvent.click(change);
    expect(picked(screen.getByRole('dialog', { name: G.name }))).toEqual([G.onlyWomen]);
    expect(apiSend).not.toHaveBeenCalled();
  });
});
