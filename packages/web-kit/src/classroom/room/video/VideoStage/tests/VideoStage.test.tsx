import { createVideoStore, type VideoStore } from '@ab/client-core/video';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VideoStage } from '@ab/web-kit/classroom/room/video/VideoStage/VideoStage';

const V = t.classroom.video;
const MP4 = { k: 'url' as const, u: 'https://cdn.example.com/lesson.mp4' };
const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };

const draw = (video: VideoStore) =>
  render(<VideoStage room={{ video, open: true, enabled: true }} />);

const leader = () => createVideoStore({ identity: 't', role: 'teacher' }, () => 0);

describe('VideoStage', () => {
  it('shows nothing without a video', () => {
    const { container } = draw(leader());
    expect(container.innerHTML).toBe('');
  });

  it('plays a direct link in a <video> with the leader’s controls', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const video = leader();
    video.open(MP4);
    draw(video);
    const el = screen.getByLabelText(V.stage, { selector: 'video' });
    expect(el.getAttribute('src')).toBe(MP4.u);
    expect(el.hasAttribute('controls')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: V.pause }));
    expect(video.state.getState().on).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: V.stop }));
    expect(video.state.getState().source).toBeNull();
  });

  it('embeds YouTube only from the id, on the nocookie host', () => {
    const video = leader();
    video.open(YT);
    draw(video);
    const frame = screen.getByTitle(V.stage);
    expect(frame.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?enablejsapi=1&playsinline=1',
    );
  });

  it('a student without control sees the video and no controls', () => {
    const video = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
    act(() => video.receive({ t: 'open', s: MP4, pos: 0 }, { identity: 't', role: 'teacher' }));
    draw(video);
    expect(screen.getByLabelText(V.stage, { selector: 'video' }).hasAttribute('controls')).toBe(
      false,
    );
    expect(screen.queryByRole('button', { name: V.stop })).toBeNull();
  });

  it('says so when the video cannot play, and the leader can still stop it', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const video = leader();
    video.open(MP4);
    draw(video);
    fireEvent.error(screen.getByLabelText(V.stage, { selector: 'video' }));
    expect(screen.getByRole('alert').textContent).toContain(V.failed);
    expect(screen.getByRole('button', { name: V.stop })).toBeTruthy();
  });

  it('asks for a tap when the browser blocks playing with sound', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('NotAllowedError'));
    const video = leader();
    video.open(MP4);
    draw(video);
    expect(await screen.findByRole('button', { name: V.tapToPlay })).toBeTruthy();
  });
});
