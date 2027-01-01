import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { SHOTS } from './adb';
import { litShares } from './capture';
import type { LitShare } from '../device.types';

// `adb shell screenrecord`: the shell's own recorder, which needs no MediaProjection, so it runs
// beside the app's own screen share. Phone size, about 1 Mbit/s (60 s stays under 9 MB).

const SIZE = '1080x2400';
const BIT_RATE = '1000000';

/** Starts a recording of at most `seconds` on the phone; stop it with finishRecording. */
export function startRecording(file: string, seconds: number): ChildProcess {
  const args = ['shell', 'screenrecord', '--size', SIZE, '--bit-rate', BIT_RATE];
  return spawn('adb', [...args, '--time-limit', String(seconds), `/sdcard/${file}`], {
    stdio: 'inherit',
  });
}

/** Stops every recording on the phone now (none running is fine); its file stays on the phone. */
export function stopRecording(): void {
  execFileSync('adb', ['shell', 'pkill -INT screenrecord || true']);
  execFileSync('sleep', ['2']);
}

/** Ends the recording (or waits for its time limit) and copies the file into SHOTS. */
export async function finishRecording(recorder: ChildProcess, file: string): Promise<string> {
  stopRecording();
  await Promise.race([once(recorder, 'exit'), new Promise((r) => setTimeout(r, 10_000))]);
  const local = join(SHOTS, file);
  execFileSync('adb', ['pull', `/sdcard/${file}`, local]);
  return local;
}

const PROBE = { width: 108, height: 240 };

/** Lit pixels of two frames a second of a recording (ffmpeg), to prove it came out black. */
export function videoShares(file: string): LitShare[] {
  const scale = `fps=2,scale=${PROBE.width}:${PROBE.height}`;
  const args = ['-v', 'error', '-i', file, '-vf', scale, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'];
  return litShares(execFileSync('ffmpeg', args, { maxBuffer: 512 * 1024 * 1024 }), PROBE);
}

/** A short recording of a still screen, pulled into SHOTS, and its brightest frame's share. */
export function recordProbe(name: string, seconds = 4): number {
  const file = `${name}.mp4`;
  const args = ['shell', 'screenrecord', '--size', SIZE, '--bit-rate', BIT_RATE];
  execFileSync('adb', [...args, '--time-limit', String(seconds), `/sdcard/${file}`]);
  const local = join(SHOTS, file);
  execFileSync('adb', ['pull', `/sdcard/${file}`, local]);
  return Math.max(0, ...videoShares(local).map((s) => s.app));
}
