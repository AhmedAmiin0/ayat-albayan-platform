import type { LitShare, WindowFlag } from '../device.types';

// What a screen capture saw, for the capture-block checks of the family app (docs/56): a raw
// `screencap` frame and `dumpsys window windows`. The status and navigation bars belong to the
// system, never to the app, so the app area leaves out the top and bottom 5 %.

const BAR_SHARE = 0.05;
const DARK = 16;
const HEADERS = [16, 12] as const;

const headerOf = (frame: Buffer, pixels: number): number =>
  HEADERS.find((h) => frame.length - h === pixels * 4) ?? HEADERS[0];

const isLit = (frame: Buffer, at: number): boolean =>
  Math.max(frame[at] ?? 0, frame[at + 1] ?? 0, frame[at + 2] ?? 0) > DARK;

interface Pixels {
  data: Buffer;
  width: number;
  height: number;
  offset: number;
}

function litRows({ data, width, height, offset }: Pixels): number[] {
  return Array.from({ length: height }, (_, y) => {
    let lit = 0;
    for (let x = 0; x < width; x += 1) lit += isLit(data, offset + (y * width + x) * 4) ? 1 : 0;
    return lit / width;
  });
}

const mean = (rows: readonly number[]): number =>
  rows.length === 0 ? 0 : rows.reduce((a, b) => a + b, 0) / rows.length;

const round = (n: number): number => Math.round(n * 10_000) / 10_000;

function shareOf(pixels: Pixels): LitShare {
  const rows = litRows(pixels);
  const bar = Math.ceil(rows.length * BAR_SHARE);
  return { whole: round(mean(rows)), app: round(mean(rows.slice(bar, rows.length - bar))) };
}

/**
 * The share of lit pixels in a raw screencap frame and in its app area (0 = fully black). An empty
 * frame is a capture the system refused (a secure window): nothing was captured.
 */
export function litShare(frame: Buffer): LitShare {
  if (frame.length < HEADERS[1]) return { whole: 0, app: 0 };
  const width = frame.readUInt32LE(0);
  const height = frame.readUInt32LE(4);
  return shareOf({ data: frame, width, height, offset: headerOf(frame, width * height) });
}

/** The same for each RGBA frame of a decoded video (frames of width x height, back to back). */
export function litShares(video: Buffer, size: { width: number; height: number }): LitShare[] {
  const bytes = size.width * size.height * 4;
  const count = Math.floor(video.length / bytes);
  return Array.from({ length: count }, (_, i) =>
    shareOf({ data: video, ...size, offset: i * bytes }),
  );
}

const WINDOW = /^\s*Window #\d+ Window\{(.+)\}:\s*$/;

/** Each window of the package in the dump, with whether FLAG_SECURE is set on it. */
export function secureWindows(dump: string, pkg: string): WindowFlag[] {
  const blocks: { window: string; lines: string[] }[] = [];
  for (const line of dump.split('\n')) {
    const head = WINDOW.exec(line);
    const last = blocks.at(-1);
    if (head?.[1]) blocks.push({ window: head[1], lines: [] });
    else last?.lines.push(line);
  }
  return blocks
    .filter((b) => b.window.split(' ').includes(pkg) || b.window.includes(` ${pkg}/`))
    .map((b) => ({ window: b.window, secure: /\bfl=[^\n]*\bSECURE\b/.test(b.lines.join('\n')) }));
}
