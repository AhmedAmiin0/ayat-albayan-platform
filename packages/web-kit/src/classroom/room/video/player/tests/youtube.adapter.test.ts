// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type {
  YouTubeApi,
  YouTubePlayerOptions,
} from '@ab/web-kit/classroom/room/video/player/player.types';
import { attachYouTube } from '@ab/web-kit/classroom/room/video/player/youtube-player.adapter';
import { loadYouTubeApi } from '@ab/web-kit/classroom/room/video/player/youtube-api.adapter';

function fakeApi() {
  const calls = { play: vi.fn(), pause: vi.fn(), seek: vi.fn(), destroy: vi.fn() };
  let options: YouTubePlayerOptions = { events: {} };
  const api: YouTubeApi = {
    Player: class {
      constructor(_frame: HTMLIFrameElement, o: YouTubePlayerOptions) {
        options = o;
      }
      playVideo = calls.play;
      pauseVideo = calls.pause;
      seekTo = calls.seek;
      getCurrentTime = () => 42;
      getPlayerState = () => 1;
      destroy = calls.destroy;
    },
  };
  return { api, calls, fire: () => options.events };
}

describe('attachYouTube', () => {
  it('gives the port once ready and drives the player', async () => {
    const { api, calls, fire } = fakeApi();
    const ready = vi.fn();
    const events = { onPlay: vi.fn(), onPause: vi.fn(), onSeek: vi.fn() };
    const failed = vi.fn();
    const frame = document.createElement('iframe');
    const close = attachYouTube({ api, frame, events, failed }, ready);
    fire().onReady?.();
    const port = ready.mock.calls[0]?.[0];
    await expect(port.play()).resolves.toBe(true);
    port.pause();
    port.seek(5);
    expect(port.position()).toBe(42);
    expect(port.playing()).toBe(true);
    expect(calls.seek).toHaveBeenCalledWith(5, true);
    fire().onStateChange?.({ data: 2 });
    fire().onStateChange?.({ data: 3 });
    expect(events.onPause).toHaveBeenCalledWith(42);
    expect(events.onPlay).not.toHaveBeenCalled();
    fire().onError?.();
    expect(failed).toHaveBeenCalledOnce();
    close();
    expect(calls.destroy).toHaveBeenCalledOnce();
  });
});

describe('loadYouTubeApi', () => {
  it('adds the API script once and resolves with the global when it is ready', async () => {
    const loaded = loadYouTubeApi();
    expect(loadYouTubeApi()).toBe(loaded);
    const scripts = document.head.querySelectorAll(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    expect(scripts).toHaveLength(1);
    const { api } = fakeApi();
    window.YT = api;
    window.onYouTubeIframeAPIReady?.();
    await expect(loaded).resolves.toBe(api);
    await expect(loadYouTubeApi()).resolves.toBe(api);
  });
});
