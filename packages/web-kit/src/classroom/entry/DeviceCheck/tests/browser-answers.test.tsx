import type { RoomEventReport } from '@ab/schedule';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  FAMILY_JOIN,
  fakeMedia,
  liveStream,
  refused,
} from '@ab/web-kit/classroom/flow/family-room.testing';
import { installRoomEvents } from '@ab/web-kit/classroom/room/livekit/room-events';
import { DeviceCheck } from '@ab/web-kit/classroom/entry/DeviceCheck';

const QUESTION = t.classroom.deviceHelp.question;
const open = () => render(<DeviceCheck join={FAMILY_JOIN} context={null} onJoin={vi.fn()} />);
const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(0)));
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  installRoomEvents(() => Promise.resolve());
});

describe('the device check and the browser’s answers', () => {
  it('points at a question left unanswered, while the camera already shows', async () => {
    fakeMedia((c) => (c.audio ? new Promise(() => undefined) : Promise.resolve(liveStream())));
    open();
    await settle();
    expect(screen.getByRole('button', { name: t.classroom.camOff })).toBeTruthy();
    expect(screen.queryByText(QUESTION)).toBeNull();
    await pass(6000);
    expect(screen.getByText(QUESTION)).toBeTruthy();
  });

  it('says nothing of a question once both answered', async () => {
    fakeMedia(() => Promise.resolve(liveStream()));
    open();
    await pass(10_000);
    expect(screen.queryByText(QUESTION)).toBeNull();
  });

  it('traces a device that did not open, with the error’s name alone', async () => {
    const sent: RoomEventReport[] = [];
    installRoomEvents((line) => Promise.resolve(sent.push(line)));
    fakeMedia((c) => (c.video ? refused('NotReadableError') : Promise.resolve(liveStream())));
    open();
    await pass(100);
    expect(sent.map(({ event, reason }) => [event, reason])).toEqual([
      ['camera_failed', 'NotReadableError'],
    ]);
  });
});
