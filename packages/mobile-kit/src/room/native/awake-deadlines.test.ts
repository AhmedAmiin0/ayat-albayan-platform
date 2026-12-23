import { awakeDeadlines } from './awake-deadlines';

const PING_ANSWER_MS = 15_000;

/** Timers as React Native runs them: none fires while asleep, the overdue ones fire on waking. */
function phoneTimers() {
  let now = 0;
  let last = 0;
  const due = new Map<number, { at: number; run: () => void }>();
  const fire = () => {
    const overdue = [...due].filter(([, timer]) => timer.at <= now);
    for (const [id, timer] of overdue) if (due.delete(id)) timer.run();
  };
  const setTimer = (run: () => void, ms: number) => {
    last += 1;
    due.set(last, { at: now + ms, run });
    return last;
  };
  return {
    native: { setTimeout: setTimer, clearTimeout: (id: number) => void due.delete(id) },
    waiting: () => due.size,
    asleep: (ms: number) => {
      now += ms;
    },
    awake: (ms: number) => {
      const end = now + ms;
      fire();
      while (now < end) {
        now += 100;
        fire();
      }
    },
  };
}

const setup = () => {
  const phone = phoneTimers();
  return { phone, timers: awakeDeadlines(phone.native), run: jest.fn() };
};

test('a deadline fires after its own time while the app is awake', () => {
  const { phone, timers, run } = setup();
  timers.setTimeout(run, PING_ANSWER_MS);
  phone.awake(PING_ANSWER_MS - 100);
  expect(run).not.toHaveBeenCalled();
  phone.awake(100);
  expect(run).toHaveBeenCalledTimes(1);
  expect(phone.waiting()).toBe(0);
});

test('time spent under another window does not count: a ping still has time for its answer', () => {
  const { phone, timers, run } = setup();
  timers.setTimeout(run, PING_ANSWER_MS);
  phone.awake(500);
  phone.asleep(60_000);
  phone.awake(5_000);
  expect(run).not.toHaveBeenCalled();
});

test('no answer after waking: the deadline still ends a dead connection', () => {
  const { phone, timers, run } = setup();
  timers.setTimeout(run, PING_ANSWER_MS);
  phone.awake(500);
  phone.asleep(60_000);
  phone.awake(PING_ANSWER_MS);
  expect(run).toHaveBeenCalledTimes(1);
});

test('the answer clears the deadline, in its first step and in a later one', () => {
  const { phone, timers, run } = setup();
  timers.clearTimeout(timers.setTimeout(run, PING_ANSWER_MS));
  const later = timers.setTimeout(run, PING_ANSWER_MS);
  phone.awake(7_300);
  timers.clearTimeout(later);
  phone.awake(PING_ANSWER_MS);
  expect(run).not.toHaveBeenCalled();
  expect(phone.waiting()).toBe(0);
});

test('a short delay (a reconnect) stays as it is: overdue, it fires on waking', () => {
  const { phone, timers, run } = setup();
  timers.setTimeout(run, 7_000);
  phone.asleep(60_000);
  phone.awake(0);
  expect(run).toHaveBeenCalledTimes(1);
  timers.clearTimeout(timers.setTimeout(run, 300));
  phone.awake(1_000);
  expect(run).toHaveBeenCalledTimes(1);
});
