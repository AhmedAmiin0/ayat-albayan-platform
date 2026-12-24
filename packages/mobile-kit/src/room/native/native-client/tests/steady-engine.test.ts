import { steadyEngine } from '../steady-engine';

const setup = () => {
  const negotiate = jest.fn(() => Promise.resolve());
  const sendLeave = jest.fn(() => Promise.resolve());
  const onLeave = jest.fn();
  const engine = { negotiate, client: { sendLeave, onLeave } };
  steadyEngine(engine);
  return { engine, negotiate, sendLeave, onLeave };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('a negotiation under another window starts on the way back, not before', async () => {
  const { engine, negotiate } = setup();
  const done = engine.negotiate();
  await Promise.resolve();
  expect(negotiate).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  await done;
  expect(negotiate).toHaveBeenCalledTimes(1);
});

test('a negotiation that fails while the app is awake still fails', async () => {
  const { engine, negotiate } = setup();
  negotiate.mockRejectedValueOnce(new Error('negotiation timed out'));
  const done = engine.negotiate();
  jest.advanceTimersByTime(1);
  await expect(done).rejects.toThrow('timed out');
});

test("the server's answer to LiveKit's own leave is not heard as a closed room", async () => {
  const { engine, sendLeave } = setup();
  await engine.client.sendLeave();
  expect(sendLeave).toHaveBeenCalledTimes(1);
  expect(engine.client.onLeave).toBeUndefined();
});

test('a leave the server sends by itself is still heard', () => {
  const { engine, onLeave } = setup();
  expect(engine.client.onLeave).toBe(onLeave);
});
