import { describe, expect, it } from 'vitest';
import { chanceOf, mixedOrder } from '.';

const SEEDS = Array.from({ length: 600 }, (_, i) => i * 7919 - 500_000);
const orders = (count: number) => SEEDS.map((seed) => mixedOrder(count, chanceOf(seed, 1)));

describe('chanceOf', () => {
  it('is the same on every device and differs by each number it is given', () => {
    expect(chanceOf(42, 3, 0)).toBe(chanceOf(42, 3, 0));
    const seen = [chanceOf(42), chanceOf(42, 0), chanceOf(42, 3), chanceOf(3, 42), chanceOf(43)];
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('is a whole number from 0 below 2^32, for negative seeds too', () => {
    for (const chance of SEEDS.map((seed) => chanceOf(seed, 2))) {
      expect(Number.isInteger(chance) && chance >= 0 && chance < 2 ** 32).toBe(true);
    }
  });

  it('spreads evenly over small choices', () => {
    const counts = [0, 1, 2, 3, 4].map(
      (n) => SEEDS.filter((seed) => chanceOf(seed, 1) % 5 === n).length,
    );
    expect(Math.min(...counts)).toBeGreaterThan(90);
    expect(Math.max(...counts)).toBeLessThan(150);
  });
});

describe('mixedOrder', () => {
  it('holds every place once, for every size', () => {
    for (const count of [1, 2, 3, 5, 7]) {
      const all = Array.from({ length: count }, (_, i) => i);
      for (const order of orders(count)) {
        expect([...order].sort((a, b) => a - b)).toEqual(all);
      }
    }
  });

  it('numbers all orders once, the written one first', () => {
    const all = [0, 1, 2, 3, 4, 5].map((rank) => mixedOrder(3, rank));
    expect(all[0]).toEqual([0, 1, 2]);
    expect(new Set(all.map(String)).size).toBe(6);
    expect(mixedOrder(3, 6)).toEqual([0, 1, 2]);
  });

  it('meets every order about equally often', () => {
    const seen = orders(3).map(String);
    const counts = [...new Set(seen)].map((order) => seen.filter((one) => one === order).length);
    expect(counts).toHaveLength(6);
    expect(Math.min(...counts)).toBeGreaterThan(70);
  });
});
