// The device parts of android-device.yml as its two matrices. Usage: node parts.mjs "<names>"
// (spaces or commas between them; none means every part), printed as GITHUB_OUTPUT lines.
import { fileURLToPath } from 'node:url';

/** One job per row: e2e/tests/device/<part>.spec.ts on one app. */
export const PARTS = [
  { app: 'staff', part: 'staff' },
  { app: 'staff', part: 'share-voice' },
  { app: 'staff', part: 'book-upload' },
  { app: 'staff', part: 'link-after-closed' },
  { app: 'family', part: 'family-capture' },
  { app: 'family', part: 'family-secure' },
  { app: 'family', part: 'family-room' },
  { app: 'family', part: 'back-to-room' },
  { app: 'family', part: 'share-box' },
  { app: 'family', part: 'meeting-link' },
  { app: 'family', part: 'link-after-closed' },
];

/** The rows of the named parts, and the apps to build for them; an unknown name is an error. */
export function matrices(names) {
  const wanted = names.split(/[\s,]+/).filter(Boolean);
  const unknown = wanted.filter((name) => !PARTS.some(({ part }) => part === name));
  if (unknown.length > 0) throw new Error(`no such device part: ${unknown.join(', ')}`);
  const device = PARTS.filter(({ part }) => wanted.length === 0 || wanted.includes(part));
  return { apps: [...new Set(device.map(({ app }) => app))], device };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, rows] of Object.entries(matrices(process.argv[2] ?? '')))
    console.log(`${name}=${JSON.stringify(rows)}`);
}
