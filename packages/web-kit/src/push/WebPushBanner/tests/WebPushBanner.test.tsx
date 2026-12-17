import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { WebPushToggle } from '@ab/web-kit/push/WebPushToggle';
import type { PushEnv } from '@ab/web-kit/push/web-push-support';
import { renderWithClient } from '@ab/web-kit/testing/query-render';
import { WebPushBanner } from '@ab/web-kit/push/WebPushBanner';

const READY: PushEnv = {
  hasServiceWorker: true,
  hasPushManager: true,
  hasNotification: true,
  permission: 'default',
  isIos: false,
  isStandalone: false,
};
const env = vi.hoisted(() => ({ current: {} as PushEnv }));
const push = vi.hoisted(() => ({
  rebindWebPush: vi.fn(),
  subscribeWebPush: vi.fn(),
  unsubscribeWebPush: vi.fn(),
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/push/web-push-support', async (orig) => ({
  ...(await orig<object>()),
  readPushEnv: () => env.current,
}));
vi.mock('@ab/web-kit/push/web-push', () => push);
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const offer = () => screen.queryByRole('region', { name: t.bell.push.banner.label });
const enable = () => screen.findByRole('button', { name: t.bell.push.banner.enable });
const later = () => screen.getByRole('button', { name: t.bell.push.banner.later });
// The toggle reads the same state: once it shows its settled text, an absent banner is not
// just the first render's loading.
const withToggle = () => (
  <>
    <WebPushBanner />
    <WebPushToggle />
  </>
);

beforeEach(() => {
  vi.resetAllMocks();
  mockApi.reset();
  env.current = READY;
  mockApi.answer('GET', '/me/web-push/key', { publicKey: 'AQID' });
  push.rebindWebPush.mockResolvedValue(null);
});

describe('WebPushBanner: shown only while this browser can turn push on', () => {
  it('off: says why, offers later, and never prompts by itself', async () => {
    renderWithClient(<WebPushBanner />);
    await enable();
    const region = screen.getByRole('region', { name: t.bell.push.banner.label });
    expect(within(region).getByText(t.bell.push.banner.body)).toBeTruthy();
    expect(later()).toBeTruthy();
    expect(push.subscribeWebPush).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...READY, hasPushManager: false }],
    [{ ...READY, isIos: true }],
    [{ ...READY, permission: 'denied' as const }],
  ])('the browser cannot (%o): nothing, and no request', (state) => {
    env.current = state;
    renderWithClient(<WebPushBanner />);
    expect(offer()).toBeNull();
    expect(mockApi.reads()).toEqual([]);
  });

  it('on: nothing', async () => {
    push.rebindWebPush.mockResolvedValue({ endpoint: 'https://push.example/1' });
    renderWithClient(withToggle());
    expect(await screen.findByText(t.bell.push.on)).toBeTruthy();
    expect(offer()).toBeNull();
  });

  it('the server has no key: nothing', async () => {
    mockApi.answer('GET', '/me/web-push/key', { publicKey: null });
    renderWithClient(withToggle());
    expect(await screen.findByText(t.bell.push.notConfigured)).toBeTruthy();
    expect(offer()).toBeNull();
  });

  it('loading: nothing while the key is on its way', () => {
    mockApi.reset('read');
    mockApi.onRead(() => new Promise(() => undefined));
    renderWithClient(<WebPushBanner />);
    expect(offer()).toBeNull();
  });

  it('the key cannot be read: nothing, rather than a button that can only fail', async () => {
    mockApi.reset('read');
    mockApi.onRead(() => Promise.reject(new Error('forbidden')));
    renderWithClient(withToggle());
    expect((await screen.findByRole('alert')).textContent).toBe(t.bell.push.failed);
    expect(offer()).toBeNull();
  });
});

describe('WebPushBanner: one tap', () => {
  it('the tap subscribes with the server key, then the banner goes', async () => {
    push.subscribeWebPush.mockResolvedValue('subscribed');
    renderWithClient(<WebPushBanner />);
    fireEvent.click(await enable());
    await waitFor(() => expect(push.subscribeWebPush).toHaveBeenCalledWith('AQID'));
    await waitFor(() => expect(offer()).toBeNull());
  });

  it('while it works the button says so and waits', async () => {
    push.subscribeWebPush.mockReturnValue(new Promise(() => undefined));
    renderWithClient(<WebPushBanner />);
    fireEvent.click(await enable());
    const working = await screen.findByRole('button', { name: t.bell.push.working });
    expect(working.hasAttribute('disabled')).toBe(true);
  });

  it('a failure says so and keeps the button to try again', async () => {
    push.subscribeWebPush.mockRejectedValue(new Error('push service down'));
    renderWithClient(<WebPushBanner />);
    fireEvent.click(await enable());
    expect((await screen.findByRole('alert')).textContent).toBe(t.bell.push.failed);
    fireEvent.click(await enable());
    await waitFor(() => expect(push.subscribeWebPush).toHaveBeenCalledTimes(2));
  });

  it('later hides it for this page load only, without asking', async () => {
    const first = renderWithClient(<WebPushBanner />);
    await enable();
    fireEvent.click(later());
    expect(offer()).toBeNull();
    expect(push.subscribeWebPush).not.toHaveBeenCalled();
    first.unmount();
    renderWithClient(<WebPushBanner />);
    expect(await enable()).toBeTruthy();
  });
});
