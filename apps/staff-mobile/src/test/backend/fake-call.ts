import { boundReads, callWith, readTimeoutFor, type ApiRequest } from '@ab/client-core';
import type { AccessToken as Token, ReadWithin as Within } from '@ab/mobile-kit/testing';
import { currentBackend } from './fake-backend';

// The kit's http modules resolve by path in jest alone (mobile-kit jest.cjs).
const token = () => jest.requireActual<typeof Token>('@ab/mobile-kit/lib/http/access-token');
const within = () => jest.requireActual<typeof Within>('@ab/mobile-kit/lib/http/read-within');

/** The token read before the fake answer, as the real client reads it before each request. */
const request = async (sent: ApiRequest): Promise<unknown> => {
  await token().accessToken();
  return currentBackend().request(sent);
};

/** The kit's call() over the fake backend: the real route parsing and read deadline around it. */
export const fakeCall = callWith(
  boundReads({ request }, (send, init, path) =>
    within().withReadDeadline(send, init, readTimeoutFor(path)),
  ),
);
