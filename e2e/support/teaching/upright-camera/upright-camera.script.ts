// Runs inside a room page before the app (addInitScript): a phone held upright. Chromium's own fake
// camera sends a wide picture and has no front or back, so the cut and the turn never showed.
// - a camera request opens a drawn picture, a microphone request the browser's own fake one;
// - the front camera draws a face, the back one a page of a book, both 720 x 1280;
// - `hold(name)`: every camera request fails with that error name, until `hold(null)`;
// - `away(hidden)`: the page goes behind another app, or comes back;
// - `cut()`: the system takes the running camera away;
// - `picture(tile)`: how the tile's <video> is laid out, and the painted boxes over it.
export const UPRIGHT_CAMERA_JS = `(() => {
  const W = 720, H = 1280;
  const md = navigator.mediaDevices;
  const real = md.getUserMedia.bind(md);
  const cameras = [
    { deviceId: 'front', label: 'camera2 1, facing front', facingMode: 'user' },
    { deviceId: 'back', label: 'camera2 0, facing back', facingMode: 'environment' },
  ];
  const state = { held: null, asked: [], live: null, hidden: false };
  const disc = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const face = (g) => {
    g.fillStyle = '#7fb7a5'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#3c6e5d'; disc(g, 360, 1180, 330, 360);
    g.fillStyle = '#f0c9a0'; disc(g, 360, 560, 200, 270);
    g.fillStyle = '#222'; disc(g, 290, 510, 24, 24); disc(g, 430, 510, 24, 24);
    g.fillRect(290, 680, 140, 18);
  };
  const book = (g) => {
    g.fillStyle = '#8a6d4b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fbf7ec'; g.fillRect(60, 160, 600, 960);
    g.fillStyle = '#333'; g.font = 'bold 96px sans-serif'; g.fillText('BOOK', 110, 320);
    for (let y = 400; y < 1060; y += 70) g.fillRect(110, y, 400 + (y % 3) * 40, 20);
  };
  const open = ({ deviceId, facingMode, label }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const draw = facingMode === 'user' ? face : book;
    draw(g);
    const timer = setInterval(() => draw(g), 100);
    const stream = c.captureStream(10);
    const [track] = stream.getVideoTracks();
    const stop = track.stop.bind(track);
    track.stop = () => { clearInterval(timer); stop(); };
    Object.defineProperty(track, 'label', { value: label });
    track.getSettings = () => ({ width: W, height: H, deviceId, facingMode });
    track.applyConstraints = () => Promise.resolve();
    state.live = track;
    return stream;
  };
  const wordOf = (want) => (typeof want === 'object' && want !== null ? (want.exact ?? want.ideal) : want);
  const pick = (video) => {
    const id = wordOf(video.deviceId), side = wordOf(video.facingMode);
    return cameras.find((c) => c.facingMode === side) ?? cameras.find((c) => c.deviceId === id) ?? cameras[0];
  };
  md.getUserMedia = async (want) => {
    if (!want.video) return real(want);
    const camera = pick(want.video);
    state.asked.push(camera.facingMode);
    if (state.held) throw new DOMException('held', state.held);
    return open(camera);
  };
  md.enumerateDevices = async () => cameras.map((c) => ({ ...c, kind: 'videoinput', groupId: '' }));
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (state.hidden ? 'hidden' : 'visible') });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => state.hidden });
  const painted = (el) => {
    const { backgroundColor, visibility } = getComputedStyle(el);
    return visibility === 'visible' && !/, 0\\)$|\\/ 0\\)$|transparent/.test(backgroundColor);
  };
  const box = (el, from) => {
    const r = el.getBoundingClientRect();
    return { x: r.x - from.x, y: r.y - from.y, w: r.width, h: r.height };
  };
  const firstFrame = async (video) => {
    for (let i = 0; i < 150 && video.videoWidth === 0; i += 1) await new Promise((ok) => setTimeout(ok, 100));
    if (video.videoWidth === 0) throw new Error('no picture arrived');
  };
  const picture = async (tile) => {
    const video = tile.querySelector('video');
    await firstFrame(video);
    const frame = video.parentElement;
    const from = frame.getBoundingClientRect();
    const at = { x: from.x + frame.clientLeft, y: from.y + frame.clientTop };
    const over = [...tile.querySelectorAll('*')].filter((el) => el !== video && !el.contains(video) && painted(el));
    const style = getComputedStyle(video);
    return {
      tile: { x: 0, y: 0, w: frame.clientWidth, h: frame.clientHeight },
      video: box(video, at),
      source: { w: video.videoWidth, h: video.videoHeight },
      fit: style.objectFit,
      mirrored: style.scale.startsWith('-1'),
      over: over.map((el) => box(el, at)).filter((r) => r.w > 1 && r.h > 1),
    };
  };
  window.__camera = {
    picture,
    asked: () => state.asked,
    live: () => state.live?.readyState === 'live',
    hold: (name) => { state.held = name; },
    away: (hidden) => { state.hidden = hidden; document.dispatchEvent(new Event('visibilitychange')); },
    cut: () => { state.live?.stop(); state.live?.dispatchEvent(new Event('ended')); },
  };
})()`;
