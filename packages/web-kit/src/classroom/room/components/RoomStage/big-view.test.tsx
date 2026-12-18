import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { RoomStage } from './RoomStage';

const V = t.classroom.video;
const me = tile({ key: 'me', name: 'سارة', isLocal: true });
const teacher = tile({ key: 't', name: 'أبرار', role: 'teacher' });

function open(focused: string | null) {
  const toggle = vi.fn();
  render(
    <RoomStage
      stage={teacher}
      board={null}
      strip={[me]}
      attach={() => () => undefined}
      actionFor={() => null}
      enlarge={{ focused, toggle }}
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

  it('no «إرجاع» when the stage holds a shared screen nobody enlarged', () => {
    open(null);
    expect(screen.queryByTestId('big-view-back')).toBeNull();
  });
});
