import { describe, expect, it } from 'vitest';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import { WorkTakers } from '@/common/jobs/work/takers';

const ORDER = ['probe.first', 'probe.second'];
const first = () => probeTaker(undefined, 'probe.first');
const second = () => probeTaker(undefined, 'probe.second');
const kindsOf = (takers: WorkTakers, off: string[] = []) =>
  takers.open(off).map((t) => t.spec.kind);

describe('WorkTakers: which kinds this process takes', () => {
  it('the most important first, whoever registered first', () => {
    const takers = new WorkTakers(ORDER);
    takers.register(second());
    takers.register(first());
    expect(kindsOf(takers)).toEqual(ORDER);
  });

  it('a kind that is switched off is not taken; an unknown name switches nothing off', () => {
    const takers = new WorkTakers(ORDER);
    takers.register(first());
    takers.register(second());
    expect(kindsOf(takers, ['probe.first', 'probe.unknown'])).toEqual(['probe.second']);
  });

  it('a kind without a place in the order, or with two takers, fails the boot', () => {
    const takers = new WorkTakers(['probe.first']);
    expect(() => takers.register(second())).toThrow('probe.second');
    takers.register(first());
    expect(() => takers.register(first())).toThrow('probe.first');
  });
});
