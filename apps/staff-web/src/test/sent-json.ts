import { z } from 'zod';

// The JSON body a mocked fetch was called with; fails when the body is not a string.
export function sentJson(init: RequestInit | undefined): unknown {
  return JSON.parse(z.string().parse(init?.body));
}
