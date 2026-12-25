import { describe, expect, it, vi } from 'vitest';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import { LaneSet } from '@/common/jobs/work/turn/lane-set';

const fakeLane = () => ({
  start: vi.fn(),
  look: vi.fn(() => Promise.resolve()),
  stop: vi.fn((_graceMs: number) => Promise.resolve()),
});

function world() {
  const lane = fakeLane();
  const laneOf = vi.fn((_own: unknown) => lane);
  return { lane, laneOf, lanes: new LaneSet(laneOf) };
}

describe('LaneSet', () => {
  it('starts one lane for all takers of it, in their order', () => {
    const { lane, laneOf, lanes } = world();
    const takers = [probeTaker(), probeTaker(undefined, 'probe.second')];
    lanes.start(takers);
    expect(laneOf.mock.calls).toEqual([[{ lane: 'paper', takers }]]);
    expect(lane.start).toHaveBeenCalledTimes(1);
  });

  it('a look goes to its lane, and nowhere while no lane runs', async () => {
    const { lane, lanes } = world();
    await lanes.look('paper');
    expect(lane.look).not.toHaveBeenCalled();
    lanes.start([probeTaker()]);
    await lanes.look('paper');
    expect(lane.look).toHaveBeenCalledTimes(1);
  });

  it('a stop leaves a part of its time for giving items back; a later look reaches nobody', async () => {
    const { lane, lanes } = world();
    lanes.start([probeTaker()]);
    await expect(lanes.stop(1_000)).resolves.toBe('stopped');
    await lanes.look('paper');
    expect(lane.stop.mock.calls).toEqual([[800]]);
    expect(lane.look).not.toHaveBeenCalled();
  });

  it('a lane that never ends holds no shutdown up', async () => {
    const { lane, lanes } = world();
    lane.stop.mockReturnValue(new Promise(() => undefined));
    lanes.start([probeTaker()]);
    await expect(lanes.stop(20)).resolves.toBe('timed-out');
  });
});
