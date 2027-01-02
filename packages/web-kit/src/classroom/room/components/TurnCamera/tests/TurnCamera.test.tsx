import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { CamTurn, TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { TurnCamera } from '@ab/web-kit/classroom/room/components/TurnCamera';

const SWITCH = t.mobileRoom.controls.switchCamera;
const own = tile({ key: 'me', isLocal: true, hasVideo: true });
const turnButton = () => screen.queryByRole('button', { name: SWITCH });

function open(shown: TileView, state: CamTurn) {
  const press = vi.fn();
  render(<TurnCamera tile={shown} turn={{ state, press }} />);
  return press;
}

describe('TurnCamera', () => {
  it('turns one’s own camera', () => {
    const press = open(own, 'ready');
    fireEvent.click(screen.getByRole('button', { name: SWITCH }));
    expect(press).toHaveBeenCalledOnce();
  });

  it.each([
    ['a phone with one camera', own, 'none'],
    ['one’s own camera while it is off', { ...own, hasVideo: false }, 'ready'],
    ['someone else’s picture', { ...own, isLocal: false }, 'ready'],
    ['one’s own shared screen', { ...own, kind: 'screen' }, 'ready'],
  ] as const)('is not on %s', (_what, shown, state) => {
    open(shown, state);
    expect(turnButton()).toBeNull();
  });

  it('is not there where the page offers no turn', () => {
    render(<TurnCamera tile={own} />);
    expect(turnButton()).toBeNull();
  });

  it('shows that it is turning, and takes no second press meanwhile', () => {
    const press = open(own, 'busy');
    const busy = screen.getByRole('button', { name: SWITCH });
    expect(busy.getAttribute('aria-busy')).toBe('true');
    expect(busy.getAttribute('aria-disabled')).toBe('true');
    expect(busy.querySelector('[data-icon=clock]')).toBeTruthy();
    expect(busy.querySelector('[data-icon=turn]')).toBeNull();
    fireEvent.click(busy);
    expect(press).not.toHaveBeenCalled();
  });
});
