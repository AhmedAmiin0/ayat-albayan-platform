import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { channelPage, kid } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { renderAt } from '@/test/render-at';
import { FamilyChat } from '@/features/children/FamilyChat';
import {
  IDLE,
  MEET,
  MESSAGES_PATH,
  NO_WINDOW,
  RUNNING_PATH,
  STUDENT,
  TARGET_PATH,
  WINDOW_PATH,
  fakeTab,
  running,
  target,
  windowOf,
} from './family-chat.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.lessonLive;

function show(reads: { running?: object; window?: object; target?: object }) {
  const answers: Record<string, unknown> = {
    [MESSAGES_PATH]: channelPage(),
    [RUNNING_PATH]: reads.running ?? IDLE,
    [WINDOW_PATH]: reads.window ?? windowOf(),
    [TARGET_PATH]: reads.target ?? target(),
  };
  mockApi.onRead(async ({ path }) => answers[path] ?? { enabled: false, peers: [] });
  renderAt(<FamilyChat student={kid({ id: STUDENT })} />);
}

/** The call button once the window read decided it (it is disabled while loading). */
const callButton = (enabled: boolean) =>
  waitFor(() => {
    const button = screen.getByRole('button', { name: W.call.call });
    expect(button.hasAttribute('aria-describedby') && !button.hasAttribute('disabled')).toBe(
      enabled,
    );
    expect(button.hasAttribute('aria-describedby')).toBe(true);
    return button;
  });

afterEach(() => {
  mockApi.reset();
  vi.restoreAllMocks();
});

describe('the family chat’s call button: the kit’s (docs/72 Part 7 item 3)', () => {
  it('before the window: disabled, the next lesson’s time in words it is described by', async () => {
    show({});
    const button = await callButton(false);
    expect(button).toHaveProperty('disabled', true);
    const note = document.getElementById(button.getAttribute('aria-describedby') ?? '');
    expect(note?.textContent).toMatch(new RegExp(`^${W.call.nextLesson.replace('{time}', '')}`));
    expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: TARGET_PATH });
  });

  it('inside the window: the press opens the lesson’s join target in a new tab', async () => {
    const { tab, open } = fakeTab();
    show({ window: windowOf({ opens_at: '2026-12-17T16:00:00.000Z', state: 'open' }) });
    fireEvent.click(await callButton(true));
    expect(open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() => expect(tab.location.href).toBe(MEET));
    expect(tab.opener).toBeNull();
  });

  it('no link to open (none added yet): the tab closes and the line says why', async () => {
    const { tab } = fakeTab();
    show({
      window: windowOf({ opens_at: '2026-12-17T16:00:00.000Z', state: 'open' }),
      target: target({ url: null }),
    });
    fireEvent.click(await callButton(true));
    expect(await screen.findByText(t.portal.joinLink.noLink)).toBeTruthy();
    expect(tab.close).toHaveBeenCalled();
  });

  it('no lesson ahead: disabled, saying so', async () => {
    show({ window: NO_WINDOW });
    expect(await screen.findByText(W.call.noLesson)).toBeTruthy();
    expect(screen.getByRole('button', { name: W.call.call })).toHaveProperty('disabled', true);
  });
});

describe('the running lesson in the family chat: the kit’s banner (item 4)', () => {
  it('the lesson’s minutes and end, and «انضم» to its join target', async () => {
    const { tab } = fakeTab();
    show({ running: running() });
    const banner = await screen.findByRole('region', { name: W.running });
    expect(banner.textContent).toContain(counted(W.elapsed, 12));
    fireEvent.click(screen.getByRole('button', { name: W.join }));
    await waitFor(() => expect(tab.location.href).toBe(MEET));
  });

  it('already inside: «عودة إلى الحلقة»', async () => {
    show({ running: running({ inside: true }) });
    expect(await screen.findByRole('button', { name: W.back })).toBeTruthy();
  });
});
