import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import {
  askMen,
  control,
  G,
  openRule,
  picked,
  serveRule,
} from '@/features/platform/settings/values/gender-rule/gender-rule.testing';
import {
  aRule,
  findRow,
  renderValues,
} from '@/features/platform/settings/values/values-test-utils';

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
}));

const v = t.settingsValues;

/** Refuses the next save, and serves this rule from then on. */
const refuses = (error: Error, now = aRule()) =>
  apiSend.mockImplementation(() => {
    serveRule(apiFetch, () => Promise.resolve(now));
    return Promise.reject(error);
  });

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('a refused save of the rule (R-OPEN-03)', () => {
  it('somebody changed it meanwhile: the new value is said and the choice stays', async () => {
    refuses(new ApiError(409, { code: 'gender_rule_changed' }), aRule({ on: false }));
    renderValues(apiFetch);
    const { box, question } = await askMen();
    fireEvent.click(control(question, G.askYes));
    const said = await within(box).findByRole('alert');
    expect(said.textContent).toBe(G.changedMeanwhile.replace('{value}', G.menToo));
    expect(screen.queryByRole('dialog', { name: G.askTitle })).toBeNull();
    expect(picked(box)).toEqual([G.menToo]);
    await waitFor(() => expect(control(box, t.common.save).disabled).toBe(true));
    fireEvent.click(control(box, G.onlyWomen));
    expect(within(box).queryByRole('alert')).toBeNull();
  });

  it('a right that was taken away: who may, and neither answers nor buttons any more', async () => {
    refuses(new ApiError(403, { code: 'system_admin_only' }), aRule({ may_change: false }));
    renderValues(apiFetch);
    const { box, question } = await askMen();
    fireEvent.click(control(question, G.askYes));
    expect((await within(box).findByText(G.holder)).textContent).toBe(G.holder);
    await waitFor(() => expect(within(box).queryByRole('group')).toBeNull());
    expect(within(box).getAllByText(G.holder)).toHaveLength(1);
    expect(within(box).getByText(G.onlyWomen)).toBeTruthy();
    expect(within(box).queryByRole('button', { name: t.common.save })).toBeNull();
    expect(within(await findRow(G.name)).queryByRole('button')).toBeNull();
  });

  it('anything else is «تعذّر حفظ القيمة», and «حفظ» may be pressed again', async () => {
    refuses(new ApiError(500, null), aRule({ on: false }));
    renderValues(apiFetch, { rule: { on: false } });
    const box = await openRule(G.menToo);
    fireEvent.click(control(box, G.onlyWomen));
    fireEvent.click(control(box, t.common.save));
    expect((await within(box).findByRole('alert')).textContent).toBe(v.saveError);
    expect(control(box, t.common.save).disabled).toBe(false);
  });
});
