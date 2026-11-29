import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { LinesCard } from '@/features/messaging/messaging/lines/LinesCard/LinesCard';
import { app, checkWith, mockApi, NULLS, row, s, toneOf, view } from './lines-card.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
});

describe('LinesCard (docs/12 §13.9–13.10, R-MSG-05)', () => {
  it('at rest: two rows, «not checked», no request, no role=status or role=alert', () => {
    renderWithClient(<LinesCard />);
    expect(screen.getAllByTestId('line-row').map((r) => r.getAttribute('data-line'))).toEqual([
      'notifications',
      'chat',
    ]);
    expect(screen.getByText(s.notChecked)).toBeTruthy();
    expect(row('chat').getByText(t.enums.waLine.chat)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
    expect(mockApi.reads()).toHaveLength(0);
    expect(screen.queryAllByRole('status')).toHaveLength(0);
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
  });

  it('a check posts once and shows the facts: number in an LTR island, raw Graph words with tones', async () => {
    await checkWith([view(), view({ line: 'chat', configured: false, ...NULLS })]);
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/messaging/lines/check',
      body: undefined,
    });
    const n = row('notifications');
    expect(n.getByText('+1 555-000-1111').closest('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(n.getByText('2222').closest('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(toneOf(n.getByText(s.configured))).toBe('ok');
    expect(toneOf(n.getByText('CONNECTED'))).toBe('ok');
    expect(toneOf(n.getByText('NOT_VERIFIED'))).toBe('neutral');
    expect(toneOf(n.getByText(s.subscribed))).toBe('ok');
    expect(screen.queryByText(s.notChecked)).toBeNull();
    const c = row('chat');
    expect(toneOf(c.getByText(s.notConfigured))).toBe('neutral');
    expect(c.queryByText(s.webhook)).toBeNull();
  });

  it('webhook states: none and other app are act, unverified is neutral with the apps listed', async () => {
    await checkWith([
      view({ subscribed_apps: [], status: 'FLAGGED' }),
      view({ line: 'chat', subscribed_apps: [app('crm')] }),
    ]);
    expect(toneOf(row('notifications').getByText(s.notSubscribed))).toBe('act');
    expect(toneOf(row('notifications').getByText('FLAGGED'))).toBe('act');
    expect(toneOf(row('chat').getByText(s.webhookOtherApp))).toBe('act');
  });

  it('an app the server cannot verify, with an override callback URL in an LTR island', async () => {
    const uri = 'https://crm.example.com/hook';
    await checkWith([
      view({ app_id: null, subscribed_apps: [app('crm', uri)] }),
      view({ line: 'chat', subscribed_apps: null }),
    ]);
    const n = row('notifications');
    expect(toneOf(n.getByText(s.webhookUnverified))).toBe('neutral');
    expect(n.getByText('app-crm · crm').closest('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(n.getByText(uri).closest('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(n.getByText(new RegExp(s.callbackOverride.replace('{url}', '').trim()))).toBeTruthy();
    expect(row('chat').queryByText(s.webhook)).toBeNull();
  });
});
