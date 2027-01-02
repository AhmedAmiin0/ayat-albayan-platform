import type { fakeRoom } from './fake-room.fixture';

// Test data only: the browser's answer to a device's next request, given when the test says so.

export function question(device: ReturnType<typeof fakeRoom>['cam']) {
  let answer: { allow: () => void; refuse: (error: Error) => void } = {
    allow: () => undefined,
    refuse: () => undefined,
  };
  device.open.mockReturnValueOnce(
    new Promise<void>((allow, refuse) => void (answer = { allow, refuse })),
  );
  return { allow: () => answer.allow(), refuse: (error: Error) => answer.refuse(error) };
}
