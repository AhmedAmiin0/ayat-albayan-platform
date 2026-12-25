import { describe, expect, it } from 'vitest';
import { freePlaces, missingSeats } from '..';
import { somePlaces } from '../../testing';

describe('freePlaces: what is left for a new child', () => {
  it('open seats, held seats and offered places all take a place', () => {
    expect(freePlaces(somePlaces({ most: 5, open: 2, held: 1, kept: 1 }))).toBe(1);
  });

  it('is never below zero, also when the group was made smaller', () => {
    expect(freePlaces(somePlaces({ most: 3, open: 4, held: 1 }))).toBe(0);
  });
});

describe('missingSeats: what the group still needs before it runs', () => {
  it('counts open seats only: a held seat is not paid yet', () => {
    expect(missingSeats(somePlaces({ least: 4, open: 3, held: 1 }))).toBe(1);
  });

  it('is zero from the smallest size on', () => {
    expect(missingSeats(somePlaces({ least: 3, open: 3 }))).toBe(0);
    expect(missingSeats(somePlaces({ least: 3, open: 5 }))).toBe(0);
  });
});
