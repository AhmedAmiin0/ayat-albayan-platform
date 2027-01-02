import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { RoomStage } from './RoomStage';

const V = t.classroom.video;
const me = tile({ key: 'me', name: 'سارة', isLocal: true, hasVideo: true });
const teacher = tile({ key: 't', name: 'أبرار', role: 'teacher' });

const turn = { state: 'ready', press: vi.fn() } as const;

function open(focused: string | null, stage: TileView = teacher) {
  const toggle = vi.fn();
  render(
    <RoomStage
      stage={stage}
      board={null}
      strip={[me, teacher].filter((x) => x !== stage)}
      attach={() => () => undefined}
      enlarge={{ focused, toggle }}
      turn={turn}
    />,
  );
  return toggle;
}

describe('RoomStage: big view', () => {
  it('«إرجاع» returns from the tile this viewer enlarged', () => {
    const toggle = open('t');
    fireEvent.click(screen.getByRole('button', { name: V.back }));
    expect(toggle).toHaveBeenCalledWith('t');
  });

  it('a strip tile offers to enlarge itself', () => {
    const toggle = open('t');
    const name = V.enlarge.replace('{name}', `سارة (${t.classroom.you})`);
    fireEvent.click(screen.getByRole('button', { name }));
    expect(toggle).toHaveBeenCalledWith('me');
  });

  it('one’s own picture still turns while it is the big one, beside «إرجاع»', () => {
    open('me', me);
    const back = screen.getByRole('button', { name: V.back });
    const turns = screen.getAllByRole('button', { name: t.mobileRoom.controls.switchCamera });
    expect(turns).toHaveLength(1);
    expect(turns[0]?.parentElement).toBe(back.parentElement);
  });

  it('no «إرجاع» when the stage holds a shared screen nobody enlarged', () => {
    open(null);
    expect(screen.queryByTestId('big-view-back')).toBeNull();
  });
});
