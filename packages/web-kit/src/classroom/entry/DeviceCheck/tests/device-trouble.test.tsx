import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  fakeMedia,
  liveStream,
  openFamilyRoom,
  refused,
} from '@ab/web-kit/classroom/flow/family-room.testing';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';

afterEach(() => localStorage.clear());

describe('the device check: a device that does not open', () => {
  it('a camera another app holds says so, in the line and on the picture, and how to go on', async () => {
    fakeMedia((c) => (c.video ? refused('NotReadableError') : Promise.resolve(liveStream())));
    openFamilyRoom(fakeClient());
    expect(await screen.findByText(t.classroom.error.cam_busy)).toBeTruthy();
    expect(screen.getByText(t.roomFlow.check.camBusy)).toBeTruthy();
    expect(screen.queryByText(t.classroom.error.device_missing)).toBeNull();
    expect(screen.getByRole('button', { name: t.classroom.retry })).toBeTruthy();
  });

  it('a refused camera shows the steps of this browser', async () => {
    fakeMedia((c) => (c.video ? refused() : Promise.resolve(liveStream())));
    openFamilyRoom(fakeClient());
    expect(await screen.findByText(t.classroom.deviceHelp.chrome)).toBeTruthy();
  });

  it('«حاول مرة أخرى» for the camera leaves a microphone closed that was switched off', async () => {
    const ask = fakeMedia((c) => (c.video ? refused() : Promise.resolve(liveStream())));
    openFamilyRoom(fakeClient());
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: t.classroom.micOff }));
    const before = ask.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: t.classroom.retry }));
    await waitFor(() => expect(ask.mock.calls.length).toBe(before + 1));
    expect(screen.getByRole('button', { name: t.classroom.micOn })).toBeTruthy();
  });

  it.each([
    { what: 'camera', kind: 'video', on: t.classroom.camOn, off: t.classroom.camOff },
    { what: 'microphone', kind: 'audio', on: t.classroom.micOn, off: t.classroom.micOff },
  ] as const)(
    'a $what that did not open reads as off, and its button tries again',
    async ({ kind, on, off }) => {
      let isHeld = true;
      fakeMedia((c) =>
        c[kind] && isHeld ? refused('NotReadableError') : Promise.resolve(liveStream()),
      );
      openFamilyRoom(fakeClient());
      await screen.findByRole('alert');
      const button = screen.getByRole('button', { name: on });
      expect(button.getAttribute('aria-pressed')).toBe('false');
      isHeld = false;
      fireEvent.click(button);
      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
      expect(screen.getByRole('button', { name: off }).getAttribute('aria-pressed')).toBe('true');
    },
  );
});
