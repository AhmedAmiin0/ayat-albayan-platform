import { LESSON_STATUSES } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { lessonsHad, lessonsLeft } from '..';
import { lessonsOfChild, weekOf } from '../../testing';

const DONE = 'completed';
const AHEAD = 'scheduled';

describe('lessonsHad: what a child had of one seat', () => {
  it('a child who moved to another group: each seat has its own lessons only', () => {
    const lessons = [
      ...lessonsOfChild('old', 1, DONE, DONE, DONE),
      ...lessonsOfChild('new', 4, DONE, AHEAD),
    ];
    expect(lessonsHad('old', lessons, weekOf(4))).toBe(3);
    expect(lessonsHad('new', lessons, weekOf(4))).toBe(1);
  });

  it('a child who came back to a group: her two seats there are two', () => {
    const lessons = [
      ...lessonsOfChild('first', 1, DONE, DONE),
      ...lessonsOfChild('between', 3, DONE),
      ...lessonsOfChild('second', 4, DONE, AHEAD),
    ];
    expect(lessonsHad('second', lessons, weekOf(4))).toBe(1);
    expect(lessonsHad('first', lessons, weekOf(4))).toBe(2);
  });

  it('a visit to another group is no lesson of her own seat', () => {
    const own = lessonsOfChild('own', 1, DONE, 'excused', DONE);
    const lessons = [...own, ...lessonsOfChild(null, 2, DONE)];
    expect(lessonsHad('own', lessons, weekOf(3))).toBe(3);
  });

  it('a child who only visited a group once had nothing of the seat she takes there later', () => {
    const lessons = [...lessonsOfChild(null, 2, DONE), ...lessonsOfChild('new', 4, AHEAD, AHEAD)];
    expect(lessonsHad('new', lessons, weekOf(3))).toBe(0);
    expect(lessonsHad('new', lessons, weekOf(4))).toBe(1);
  });

  it('her private lessons belong to no seat', () => {
    const lessons = [...lessonsOfChild(null, 1, DONE, DONE), ...lessonsOfChild('own', 1, DONE)];
    expect(lessonsHad('own', lessons, weekOf(2))).toBe(1);
  });

  it('stays for a child who joined late when a lesson before it is cancelled afterwards', () => {
    const before = lessonsOfChild('own', 1, 'cancelled_by_teacher');
    const own = lessonsOfChild('own', 2, DONE, AHEAD);
    expect(lessonsLeft({ meetings: 3, lessons: [...before, ...own] }, weekOf(2))).toBe(2);
    expect(lessonsHad('own', own, weekOf(2))).toBe(1);
  });

  it.each(LESSON_STATUSES)('a lesson that has begun and is %s', (status) => {
    const isGone = ['cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled'].includes(status);
    expect(lessonsHad('own', lessonsOfChild('own', 3, status), weekOf(3))).toBe(isGone ? 0 : 1);
  });
});

describe('lessonsHad: a child who joins at lesson 4, and the order changes', () => {
  it('lesson 5 is moved to a day before lesson 4: had like any other', () => {
    const lessons = [
      ...lessonsOfChild('own', 4, AHEAD, 'rescheduled'),
      ...lessonsOfChild('own', 3.5, DONE),
    ];
    expect(lessonsHad('own', lessons, weekOf(3.5))).toBe(1);
    expect(lessonsHad('own', lessons, weekOf(5))).toBe(2);
  });

  it('lesson 4 gets a time behind lesson 5: that one is had before it', () => {
    const lessons = [...lessonsOfChild('own', 5.5, AHEAD), ...lessonsOfChild('own', 5, DONE)];
    expect(lessonsHad('own', lessons, weekOf(5))).toBe(1);
    expect(lessonsHad('own', lessons, weekOf(5.5))).toBe(2);
  });
});
