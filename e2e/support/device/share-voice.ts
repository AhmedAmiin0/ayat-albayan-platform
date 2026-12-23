import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGE, shell, SHOTS } from './adb';

// What Android says about the staff app's screen share while the person is in another app: the
// share service's foreground types (a hex mask or labels, by Android version) and any silenced
// recording in the audio service.

const MEDIA_PROJECTION = 0x20;
const CAMERA = 0x40;
const MICROPHONE = 0x80;

export interface ShareVoice {
  shareService: boolean;
  microphone: boolean;
  silenced: string[];
}

const save = (name: string, text: string): void => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(join(SHOTS, name), text);
};

const maskHasMic = (mask: number): boolean =>
  (mask & MEDIA_PROJECTION) !== 0 && (mask & MICROPHONE) !== 0 && (mask & CAMERA) === 0;

const labelHasMic = (label: string): boolean =>
  label.includes('mediaProjection') && label.includes('microphone') && !label.includes('camera');

function micTyped(services: string): boolean {
  const masks = [...services.matchAll(/(?:foregroundServiceType|types)=(?:0x)?([0-9a-f]{8})\b/gi)];
  const labels = [...services.matchAll(/types=([A-Za-z|_]+)/g)];
  return (
    masks.some((m) => maskHasMic(Number.parseInt(m[1] ?? '0', 16))) ||
    labels.some((m) => labelHasMic(m[1] ?? ''))
  );
}

/** Grants what the room asks for at runtime, as a person would on the first join. */
export function grantRoom(pkg: string): void {
  for (const p of ['RECORD_AUDIO', 'CAMERA', 'POST_NOTIFICATIONS']) {
    shell(`pm grant ${pkg} android.permission.${p} || true`);
  }
}

/** The share service, whether it carries the microphone type, and silenced recordings. */
export function shareVoice(name: string): ShareVoice {
  const services = shell(`dumpsys activity services ${PACKAGE.staff}`);
  const audio = shell('dumpsys audio');
  save(`${name}.services.txt`, services);
  save(`${name}.audio.txt`, audio);
  const mic = shell(
    `dumpsys package ${PACKAGE.staff} | grep -E 'RECORD_AUDIO|FOREGROUND_SERVICE' || true`,
  );
  const keep = /ServiceRecord|types=|foregroundServiceType|isForeground|MediaProjection/;
  const lines = services.split('\n').filter((line) => keep.test(line));
  console.log(`SHARE-VOICE ${name} services:\n${lines.join('\n')}\npermissions:\n${mic}`);
  const records = audio
    .split('\n')
    .filter((line) => /silenced|RecordActivityMonitor|riid/i.test(line));
  const ops = shell(
    `dumpsys appops --package ${PACKAGE.staff} 2>/dev/null | grep -A4 RECORD_AUDIO || true`,
  );
  console.log(`SHARE-VOICE ${name} appops:\n${ops}`);
  const log = shell('logcat -d -s MediaProjectionService:* ActivityManager:W AndroidRuntime:E');
  const fgs = log.split('\n').filter((line) => /MediaProjection|microphone|foreground/i.test(line));
  console.log(`SHARE-VOICE ${name} logcat:\n${fgs.slice(-30).join('\n')}`);
  console.log(`SHARE-VOICE ${name} audio:\n${records.slice(0, 40).join('\n')}`);
  return {
    shareService: services.includes('MediaProjectionService'),
    microphone: micTyped(services),
    silenced: audio.split('\n').filter((line) => /silenced:\s*true/i.test(line)),
  };
}
