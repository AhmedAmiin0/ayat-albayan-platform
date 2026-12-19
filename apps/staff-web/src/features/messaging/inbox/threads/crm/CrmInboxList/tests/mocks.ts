import { mockCall } from '@ab/testing/mock-call';

/** The fake api the gated list tests answer through (each file mocks call() onto it). */
export const mockApi = mockCall();
