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
  const masks = [...services.matchAll(/(?:foregroundServiceType|types)=0x([0-9a-f]+)/gi)];
  const labels = [...services.matchAll(/types=([A-Za-z|_]+)/g)];
  return (
    masks.some((m) => maskHasMic(Number.parseInt(m[1] ?? '0', 16))) ||
    labels.some((m) => labelHasMic(m[1] ?? ''))
  );
}

/** The share service, whether it carries the microphone type, and silenced recordings. */
export function shareVoice(name: string): ShareVoice {
  const services = shell(`dumpsys activity services ${PACKAGE.staff}`);
  const audio = shell('dumpsys audio');
  save(`${name}.services.txt`, services);
  save(`${name}.audio.txt`, audio);
  return {
    shareService: services.includes('MediaProjectionService'),
    microphone: micTyped(services),
    silenced: audio.split('\n').filter((line) => /silenced:\s*true/i.test(line)),
  };
}
