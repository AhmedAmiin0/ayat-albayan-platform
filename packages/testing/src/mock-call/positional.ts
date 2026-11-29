import type { CallHandler, SeenCall } from './mock-call.types';

/** A pair-era read answer `(path) => …` as a mockCall read handler. */
export const byPath =
  (answer: (path: string) => unknown): CallHandler =>
  ({ path }) =>
    answer(path);

/** The pair sent `apiSend(method, path)` with no third argument when there was no body. */
const sendArgs = ({ method, path, body }: SeenCall): [string, string, unknown?] =>
  body === undefined ? [method, path] : [method, path, body];

/** A pair-era send answer `(method, path, body) => …` as a mockCall write handler. */
export const bySend =
  (answer: (method: string, path: string, body?: unknown) => unknown): CallHandler =>
  (request) =>
    answer(...sendArgs(request));
