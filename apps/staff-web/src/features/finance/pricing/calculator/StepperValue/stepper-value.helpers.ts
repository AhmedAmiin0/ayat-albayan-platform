/** Hands a typed whole number to `set`; anything else leaves the value as it is. */
export function setTyped(text: string, set: (n: number) => void) {
  const n = Number.parseInt(text, 10);
  if (Number.isInteger(n)) set(n);
}
