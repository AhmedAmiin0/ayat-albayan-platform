import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { tile as aTile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { VideoTile } from './VideoTile';

const tile = (over: Partial<TileView> = {}): TileView =>
  aTile({ key: 'p1', name: 'P', hasVideo: true, videoRev: 'r1', ...over });

const show = (view: TileView) => {
  const detach = vi.fn();
  const attach = vi.fn(() => detach);
  const { container, unmount } = render(<VideoTile tile={view} attach={attach} />);
  return { attach, detach, unmount, video: container.querySelector('video') };
};

describe('VideoTile', () => {
  it('attaches the track to its video and detaches on unmount', () => {
    const { attach, detach, unmount, video } = show(tile());
    expect(attach).toHaveBeenCalledWith('p1', video);
    unmount();
    expect(detach).toHaveBeenCalledTimes(1);
  });

  it('shows the initial without a track and never attaches', () => {
    const { attach, video } = show(tile({ hasVideo: false }));
    expect(video).toBeNull();
    expect(attach).not.toHaveBeenCalled();
  });

  it('mirrors only the local camera and fits a screen', () => {
    expect(show(tile({ isLocal: true })).video?.className).toContain('-scale-x-100');
    const screenVideo = show(tile({ kind: 'screen', key: 's' })).video;
    expect(screenVideo?.className).toContain('object-contain');
    expect(screenVideo?.className).not.toContain('-scale-x-100');
  });

  it('names the tile and says when a camera is muted', () => {
    show(tile({ isLocal: true, micOn: false }));
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toBe(`P (${t.classroom.you})`);
    expect(screen.getByText(t.classroom.muted)).toBeTruthy();
  });

  it('names a shared board and a screen after their owner', () => {
    show(tile({ isBoard: true, kind: 'screen', micOn: false }));
    expect(screen.queryByText(t.classroom.muted)).toBeNull();
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toBe(
      t.classroom.boardOf.replace('{name}', 'P'),
    );
  });
});
