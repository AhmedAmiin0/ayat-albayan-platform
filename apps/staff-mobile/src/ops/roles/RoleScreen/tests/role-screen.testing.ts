import { mockCall } from '@ab/testing/mock-call';

export const ROLE_ID = '0b3c2d1e-0d0a-4c8e-9a51-2a6b0f6d9e12';

export const mockApi = mockCall();

type BeforeRemove = (e: { preventDefault: () => void; data: { action: object } }) => void;

/** The screen's navigator: the `beforeRemove` listeners it holds, and what it was told to do. */
export const mockNavigation = {
  listeners: new Set<BeforeRemove>(),
  dispatch: jest.fn(),
  addListener(_event: 'beforeRemove', listener: BeforeRemove) {
    mockNavigation.listeners.add(listener);
    return () => mockNavigation.listeners.delete(listener);
  },
  /** A back or swipe: whether some listener held it. */
  leave(action: object): boolean {
    const preventDefault = jest.fn();
    mockNavigation.listeners.forEach((listener) => listener({ preventDefault, data: { action } }));
    return preventDefault.mock.calls.length > 0;
  },
};
