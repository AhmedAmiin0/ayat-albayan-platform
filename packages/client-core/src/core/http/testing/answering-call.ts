import { mockCall, type MockCall } from '@ab/testing/mock-call';
import { parseResponse } from '../api-client';

/** A fake call() whose answers misfit with the client's own bad_response, as call() rejects. */
export const parsedCall = (): MockCall => mockCall({ parse: parseResponse });

/** A parsed fake call() that answers every read and write with `answer`. */
export function answeringCall(answer: unknown): MockCall {
  const api = parsedCall();
  api.onRead(() => answer);
  api.onWrite(() => answer);
  return api;
}
