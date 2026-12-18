// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  htmlVideoPlayer,
  listenHtmlVideo,
} from '@ab/web-kit/classroom/room/video/player/html-video.adapter';

describe('htmlVideoPlayer', () => {
  it('plays, pauses and seeks the element', async () => {
    const el = document.createElement('video');
    const play = vi.spyOn(el, 'play').mockResolvedValue(undefined);
    const pause = vi.spyOn(el, 'pause').mockImplementation(() => undefined);
    const port = htmlVideoPlayer(el);
    await expect(port.play()).resolves.toBe(true);
    port.pause();
    port.seek(12);
    expect(play).toHaveBeenCalledOnce();
    expect(pause).toHaveBeenCalledOnce();
    expect(port.position()).toBe(12);
    expect(port.playing()).toBe(false);
  });

  it('says false when the browser blocks playing', async () => {
    const el = document.createElement('video');
    vi.spyOn(el, 'play').mockRejectedValue(new Error('NotAllowedError'));
    await expect(htmlVideoPlayer(el).play()).resolves.toBe(false);
  });

  it('reports the element’s own play, pause and seek until unlistened', () => {
    const el = document.createElement('video');
    const events = { onPlay: vi.fn(), onPause: vi.fn(), onSeek: vi.fn() };
    const off = listenHtmlVideo(el, events);
    el.dispatchEvent(new Event('play'));
    el.dispatchEvent(new Event('pause'));
    el.dispatchEvent(new Event('seeked'));
    off();
    el.dispatchEvent(new Event('play'));
    expect(events.onPlay).toHaveBeenCalledOnce();
    expect(events.onPause).toHaveBeenCalledOnce();
    expect(events.onSeek).toHaveBeenCalledOnce();
  });
});
