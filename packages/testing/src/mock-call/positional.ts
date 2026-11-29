import type { CallHandler } from './mock-call.types';

/** A pair-era read answer `(path) => …` as a mockCall read handler. */
export const byPath =
  (answer: (path: string) => unknown): CallHandler =>
  ({ path }) =>
    answer(path);

/** A pair-era send answer `(method, path, body) => …` as a mockCall write handler. */
export const bySend =
  (answer: (method: string, path: string, body?: unknown) => unknown): CallHandler =>
  ({ method, path, body }) =>
    answer(method, path, body);
