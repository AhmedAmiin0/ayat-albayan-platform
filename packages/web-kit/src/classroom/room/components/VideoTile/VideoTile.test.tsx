import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VideoTile } from './VideoTile';
import type { VideoTileProps } from './VideoTile.types';

const C = t.classroom;
const open = (props: Partial<VideoTileProps> & Pick<VideoTileProps, 'tile'>) => {
  const detach = vi.fn();
  const attach = vi.fn(() => detach);
  const view = render(
    <ul>
      <VideoTile attach={attach} {...props} />
    </ul>,
  );
  return { attach, detach, view };
};
const own = tile({ key: 'me', name: 'سارة', isLocal: true, hasVideo: true, videoRev: 'a' });

describe('VideoTile', () => {
  it.each([
    ['one’s own camera', own, `سارة (${C.you})`],
    ['another’s camera', tile({ key: 't', name: 'أبرار' }), 'أبرار'],
    [
      'a shared screen',
      tile({ key: 't:s', name: 'أبرار', kind: 'screen' }),
      C.screenOf.replace('{name}', 'أبرار'),
    ],
    [
      'a shared board',
      tile({ key: 't:s', name: 'أبرار', kind: 'screen', isBoard: true }),
      C.boardOf.replace('{name}', 'أبرار'),
    ],
  ])('is named by whose it is: %s', (_what, shown, name) => {
    open({ tile: shown });
    expect(screen.getByRole('listitem', { name })).toBeTruthy();
  });

  it('shows the first letter without a picture, and attaches the picture once it is there', () => {
    const { attach, detach, view } = open({ tile: { ...own, hasVideo: false } });
    expect(screen.getByText('س')).toBeTruthy();
    expect(attach).not.toHaveBeenCalled();
    view.rerender(<VideoTile tile={own} attach={attach} />);
    expect(attach).toHaveBeenCalledWith('me', expect.any(HTMLVideoElement));
    view.rerender(<VideoTile tile={{ ...own, videoRev: 'b' }} attach={attach} />);
    expect(detach).toHaveBeenCalledOnce();
    expect(attach).toHaveBeenCalledTimes(2);
  });

  it('shows a mirrored camera as in a mirror, and the back one as it is', () => {
    const drawn = () => document.querySelector('video')?.className;
    const { view } = open({ tile: { ...own, mirrored: true } });
    expect(drawn()).toContain('-scale-x-100');
    view.rerender(<VideoTile tile={own} attach={() => vi.fn()} />);
    expect(drawn()).not.toContain('-scale-x-100');
  });

  it('says in words that the microphone is closed and who speaks, in the strip too', () => {
    open({ tile: { ...own, micOn: false, speaking: true }, strip: true });
    expect(screen.getByText(C.muted)).toBeTruthy();
    expect(screen.getByText(C.speaking)).toBeTruthy();
  });

  it('the staff’s tools are on a tile of the grid, and in the list of people for the strip', () => {
    const action = <button type="button">{C.mute.mic}</button>;
    const { view } = open({ tile: own, action });
    expect(screen.getByRole('button', { name: C.mute.mic })).toBeTruthy();
    view.rerender(<VideoTile tile={own} action={action} strip attach={() => vi.fn()} />);
    expect(screen.queryByRole('button', { name: C.mute.mic })).toBeNull();
  });

  it('turns one’s own camera, in the strip too', () => {
    const press = vi.fn();
    open({ tile: own, strip: true, turn: { state: 'ready', press } });
    fireEvent.click(screen.getByRole('button', { name: t.mobileRoom.controls.switchCamera }));
    expect(press).toHaveBeenCalledOnce();
  });

  it('enlarges itself from the strip', () => {
    const toggle = vi.fn();
    open({ tile: own, strip: true, enlarge: { focused: null, toggle } });
    fireEvent.click(screen.getByTestId('tile-enlarge'));
    expect(toggle).toHaveBeenCalledWith('me');
  });
});
