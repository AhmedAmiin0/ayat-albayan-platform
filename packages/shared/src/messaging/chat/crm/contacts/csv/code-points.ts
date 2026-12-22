// String.fromCodePoint takes its points as arguments, which an engine caps, so a 5 MB file
// is turned into text in slices.
const SLICE = 8192;

export function fromCodePoints(points: readonly number[]): string {
  const parts: string[] = [];
  for (let at = 0; at < points.length; at += SLICE) {
    parts.push(String.fromCodePoint(...points.slice(at, at + SLICE)));
  }
  return parts.join('');
}
