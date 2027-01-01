import type { TeacherCard } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { teachersForAll } from '../teachers-for-all';

type Card = TeacherCard & { id: string };
const card = (id: string, over: TeacherCard = {}): Card => ({ id, ...over });
const ONLY = { girl_list: 'women_only' } as const;

const boy = [card('omar'), card('noor'), card('hana')];
const girl = [card('noor', ONLY), card('hana', ONLY)];

describe('teachersForAll: children booked together (R-OPEN)', () => {
  it('keeps the teachers who may teach every child', () => {
    expect(teachersForAll([boy, girl]).map((c) => c.id)).toEqual(['noor', 'hana']);
  });

  it('takes the cards of the girl, whichever child stands first', () => {
    expect(teachersForAll([boy, girl])).toEqual(girl);
    expect(teachersForAll([girl, boy])).toEqual(girl);
  });

  it('leaves out the man of one sister for the other', () => {
    const hers = card('omar', { ...ONLY, current_man: true });
    expect(teachersForAll([[hers, ...girl], girl])).toEqual(girl);
  });

  it('one child keeps the list as the server sent it', () => {
    expect(teachersForAll([boy])).toEqual(boy);
  });

  it('nobody fits when one child has nobody, and without a list', () => {
    expect(teachersForAll([boy, []])).toEqual([]);
    expect(teachersForAll([])).toEqual([]);
  });
});
