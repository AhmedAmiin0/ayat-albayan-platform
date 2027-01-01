import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import {
  askMen,
  changeName,
  control,
  G,
  lines,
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

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('the second question before men may teach girls (R-OPEN-03)', () => {
  it('says what stands now, what comes and what changes; its no has the focus', async () => {
    renderValues(apiFetch);
    const { question } = await askMen();
    expect(within(question).getByText(G.askLead)).toBeTruthy();
    expect(within(question).getByRole('heading', { name: G.whatChanges })).toBeTruthy();
    expect(lines(question)).toEqual([
      G.answerNow.replace('{value}', G.onlyWomen),
      G.answerNext.replace('{value}', G.menToo),
      G.looserBooking,
      G.looserFilter,
    ]);
    const lead = question.getAttribute('aria-describedby');
    expect(document.getElementById(lead ?? '')?.textContent).toBe(G.askLead);
    expect(control(question, G.askYes)).toBeTruthy();
    expect(document.activeElement).toBe(control(question, t.common.cancel));
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('cancel and Escape send nothing and leave the choice as it was', async () => {
    renderValues(apiFetch);
    const { box, question } = await askMen();
    fireEvent.click(control(question, t.common.cancel));
    expect(screen.queryByRole('dialog', { name: G.askTitle })).toBeNull();
    expect(picked(box)).toEqual([G.menToo]);
    fireEvent.click(control(box, t.common.save));
    const again = screen.getByRole('dialog', { name: G.askTitle });
    fireEvent.keyDown(control(again, t.common.cancel), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: G.askTitle })).toBeNull();
    expect(picked(screen.getByRole('dialog', { name: G.name }))).toEqual([G.menToo]);
    expect(control(box, t.common.save).disabled).toBe(false);
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('its yes saves the looser answer as confirmed', async () => {
    apiSend.mockResolvedValue(aRule({ on: false }));
    renderValues(apiFetch);
    const { question } = await askMen();
    serveRule(apiFetch, () => Promise.resolve(aRule({ on: false })));
    fireEvent.click(control(question, G.askYes));
    expect(await screen.findByText(v.savedNamed.replace('{name}', G.name))).toBeTruthy();
    expect(apiSend.mock.calls).toEqual([
      ['PUT', RULE_PATH, { on: false, seen: true, confirmed: true }],
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('button', { name: changeName(G.menToo) })).toBeTruthy();
  });

  it('while the yes is on its way it cannot be sent twice', async () => {
    apiSend.mockImplementation(() => new Promise(() => undefined));
    renderValues(apiFetch);
    const { question } = await askMen();
    fireEvent.click(control(question, G.askYes));
    await waitFor(() => expect(control(question, G.askYes).disabled).toBe(true));
    expect(apiSend).toHaveBeenCalledTimes(1);
  });

  it('nor taken back: the no rests, and Escape leaves the question until it is answered', async () => {
    apiSend.mockImplementation(() => new Promise(() => undefined));
    renderValues(apiFetch);
    const { question } = await askMen();
    fireEvent.click(control(question, G.askYes));
    await waitFor(() => expect(control(question, t.common.cancel).disabled).toBe(true));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: G.askTitle })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: G.name })).toBeTruthy();
  });
});
