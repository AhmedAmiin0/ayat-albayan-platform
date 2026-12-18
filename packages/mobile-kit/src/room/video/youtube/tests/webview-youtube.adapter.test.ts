import { webViewYouTube } from '../webview-youtube.adapter';

const say = (msg: object) => JSON.stringify(msg);

const setup = () => {
  const run = jest.fn((_js: string) => undefined);
  const yt = webViewYouTube();
  yt.attach({ injectJavaScript: run });
  return { run, yt };
};

test('the room drives the page’s player: play, pause, a safe numeric seek', async () => {
  const { run, yt } = setup();
  expect(await yt.port.play()).toBe(true);
  expect(run).toHaveBeenLastCalledWith(expect.stringContaining('playVideo()'));
  yt.port.pause();
  expect(run).toHaveBeenLastCalledWith(expect.stringContaining('pauseVideo()'));
  yt.port.seek(12.34);
  expect(run).toHaveBeenLastCalledWith(expect.stringContaining('seekTo(12.3, true)'));
  yt.port.seek(Number.NaN);
  expect(run).toHaveBeenLastCalledWith(expect.stringContaining('seekTo(0, true)'));
});

test('the page’s answers: ready, its play and pause, and its error', () => {
  const { yt } = setup();
  expect(yt.hear(say({ e: 'ready' }))).toEqual({ kind: 'ready' });
  expect(yt.hear(say({ e: 'state', s: 1, t: 4.2 }))).toEqual({ kind: 'play', pos: 4.2 });
  expect(yt.hear(say({ e: 'state', s: 2, t: 5 }))).toEqual({ kind: 'pause', pos: 5 });
  expect(yt.hear(say({ e: 'state', s: 3, t: 5 }))).toBeNull();
  expect(yt.hear(say({ e: 'error', c: 150 }))).toEqual({ kind: 'failed' });
});

test('the position and playing are read from the page’s last tick', () => {
  const { yt } = setup();
  expect([yt.port.position(), yt.port.playing()]).toEqual([0, false]);
  expect(yt.hear(say({ e: 'time', s: 1, t: 61.5 }))).toBeNull();
  expect([yt.port.position(), yt.port.playing()]).toEqual([61.5, true]);
});

test('anything else from the page is ignored', () => {
  const { yt } = setup();
  expect(yt.hear('{oops')).toBeNull();
  expect(yt.hear(say({ e: 'time', t: -1, s: 1 }))).toBeNull();
  expect(yt.hear(say({ e: 'navigate', to: 'x' }))).toBeNull();
  expect(yt.port.position()).toBe(0);
});

test('before the page mounts, a command goes nowhere', () => {
  expect(() => webViewYouTube().port.pause()).not.toThrow();
});
