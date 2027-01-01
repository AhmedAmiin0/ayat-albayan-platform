import { fillSlots } from '@ab/client-core';
import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, renderWithClient, t } from '@ab/web-kit';
import { CreateLinkDialog } from '@/features/platform/short-links/create/CreateLinkDialog';
import { RULES, withRules } from '@ab/client-core/short-links/testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.shortLinks.form;
const TEN = { ...RULES, defaultDays: 10, purgeDays: 14 };
const chip = (days: number) => screen.findByRole('radio', { name: counted(F.days, days) });
const purgeNote = (days: number) => fillSlots(F.purgeNote, { days: counted(F.days, days) });

function open(rules: () => unknown) {
  mockApi.onRead(withRules(() => [], rules));
  renderWithClient(<CreateLinkDialog onClose={vi.fn()} onCreated={vi.fn()} />);
}

/** An answer the test lets through when it wants to. */
function lateRules() {
  let arrive: (rules: typeof TEN) => void = () => undefined;
  const answer = new Promise((resolve) => {
    arrive = resolve;
  });
  return { answer: () => answer, arrive: () => act(async () => arrive(TEN)) };
}

afterEach(() => {
  vi.clearAllMocks();
  mockApi.clear();
});

describe('a new link follows the rules of the server', () => {
  it('default 10 days: the form starts on 10 and the chip is lit', async () => {
    open(() => TEN);
    expect(await chip(10)).toHaveProperty('checked', true);
    expect(screen.getByText(purgeNote(14))).toBeTruthy();
  });

  it('rules that come late move an untouched form', async () => {
    const late = lateRules();
    open(late.answer);
    expect(await chip(7)).toHaveProperty('checked', true);
    await late.arrive();
    expect(await chip(10)).toHaveProperty('checked', true);
  });

  it('rules that come late do not overwrite a choice', async () => {
    const late = lateRules();
    open(late.answer);
    fireEvent.click(await chip(3));
    await late.arrive();
    expect(await chip(10)).toHaveProperty('checked', false);
    expect(await chip(3)).toHaveProperty('checked', true);
  });

  it('an api without the route: 7 and 30, and nothing said', async () => {
    open(() => Promise.reject(new ApiError(404, { code: 'short_link_not_found' })));
    expect(await chip(7)).toHaveProperty('checked', true);
    expect(screen.getByText(purgeNote(30))).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
