import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { StageScreen } from './StageScreen';

const S = t.classroom.stage;
const SCREEN = tile({ key: 't1:screen', name: 'المعلمة', kind: 'screen', hasVideo: true });
const STRIP = [tile({ key: 'g1', name: 'سهيلة', role: 'guest' })];

const setFullscreenEnabled = (on: boolean) =>
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: on });

function renderStage(strip: TileView[] = STRIP) {
  const attach = vi.fn(() => () => undefined);
  const press = vi.fn();
  const turn = { state: 'ready', press } as const;
  render(<StageScreen screen={SCREEN} strip={strip} attach={attach} turn={turn} />);
  return { press };
}

const stage = () => screen.getByRole('button', { name: S.maximize });
const peopleList = () => screen.queryByRole('list', { name: t.classroom.people });

describe('StageScreen', () => {
  afterEach(() => setFullscreenEnabled(false));

  it('starts unmaximised with the screen tile and no strip', () => {
    setFullscreenEnabled(false);
    renderStage();
    expect(stage().getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('list', { name: t.classroom.title })).not.toBeNull();
    expect(peopleList()).toBeNull();
  });

  it('a click maximises into the overlay, shows the strip, and a second click leaves it', () => {
    setFullscreenEnabled(false);
    renderStage();
    fireEvent.click(stage());
    const on = screen.getByRole('button', { name: S.minimize });
    expect(on.getAttribute('aria-pressed')).toBe('true');
    expect(peopleList()).not.toBeNull();
    expect(screen.getByRole('listitem', { name: 'سهيلة' })).toBeTruthy();
    fireEvent.click(on);
    expect(stage().getAttribute('aria-pressed')).toBe('false');
  });

  it('one’s own camera still turns beside the maximised screen, which stays as it is', () => {
    setFullscreenEnabled(false);
    const { press } = renderStage([tile({ key: 'me', isLocal: true, hasVideo: true })]);
    fireEvent.click(stage());
    fireEvent.click(screen.getByRole('button', { name: t.mobileRoom.controls.switchCamera }));
    expect(press).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: S.minimize })).toBeTruthy();
  });

  it('Enter and Space toggle it; any other key does nothing', () => {
    setFullscreenEnabled(false);
    renderStage();
    fireEvent.keyDown(stage(), { key: 'a' });
    expect(stage().getAttribute('aria-pressed')).toBe('false');
    fireEvent.keyDown(stage(), { key: 'Enter' });
    const on = screen.getByRole('button', { name: S.minimize });
    fireEvent.keyDown(on, { key: ' ' });
    expect(stage().getAttribute('aria-pressed')).toBe('false');
  });

  it('the people button hides and shows the strip while maximised', () => {
    setFullscreenEnabled(false);
    renderStage();
    fireEvent.click(stage());
    fireEvent.click(screen.getByRole('button', { name: S.hideStrip }));
    expect(peopleList()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: S.showStrip }));
    expect(peopleList()).not.toBeNull();
  });

  it('no strip when nobody else is in the room', () => {
    setFullscreenEnabled(false);
    renderStage([]);
    fireEvent.click(stage());
    expect(screen.getByRole('button', { name: S.hideStrip })).not.toBeNull();
    expect(peopleList()).toBeNull();
  });
});
