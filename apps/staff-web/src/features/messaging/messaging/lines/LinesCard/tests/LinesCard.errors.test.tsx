import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { LinesCard } from '@/features/messaging/messaging/lines/LinesCard/LinesCard';
import { checkWith, mockApi, row, s, view } from './lines-card.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const lang = vi.hoisted(() => ({ en: false }));
vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => {
  const real = await orig<{ t: object }>();
  return {
    ...real,
    get t() {
      return lang.en ? en : real.t;
    },
  };
});

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
  lang.en = false;
});

describe('LinesCard (docs/12 §13.9–13.10, R-MSG-05)', () => {
  it('a failed Graph call is listed with Meta’s message', async () => {
    const errors = [{ step: 'phone' as const, code: 4242, message: 'Invalid OAuth access token' }];
    await checkWith([view({ errors, status: null, quality_rating: null }), view({ line: 'chat' })]);
    const item = row('notifications').getByText('Invalid OAuth access token').closest('li');
    expect(item?.textContent).toBe(
      `${s.callFailed.replace('{message}', 'Invalid OAuth access token')}(4242)`,
    );
  });

  it('a rejected check shows a Toast and no role=alert', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('boom')));
    renderWithClient(<LinesCard />);
    fireEvent.click(screen.getByRole('button', { name: s.check }));
    expect((await screen.findByRole('status')).textContent).toContain(s.checkFailed);
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(screen.getByText(s.notChecked)).toBeTruthy();
  });

  it('in English', async () => {
    lang.en = true;
    renderWithClient(<LinesCard />);
    expect(screen.getByRole('button', { name: 'Check lines' })).toBeTruthy();
    expect(screen.getByText('Not checked yet')).toBeTruthy();
    expect(screen.getByText('Chat line')).toBeTruthy();
  });
});
