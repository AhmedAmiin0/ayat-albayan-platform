import type { BroadcastParams } from '@ab/shared';

const SLOT = /\{\{(\d+)\}\}/g;

/** The template body as the sample person reads it: each {{n}} with its fixed value. */
export function previewBody(input: {
  body: string;
  params: BroadcastParams;
  firstName: string | null;
}): string {
  return input.body.replace(SLOT, (slot, n: string) => {
    const value = input.params[n];
    if (value === undefined) return slot;
    return value.source === 'text' ? value.value : (input.firstName ?? value.fallback);
  });
}
