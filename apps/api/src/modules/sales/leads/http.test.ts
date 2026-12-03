import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { contactOf, e164Of, searchTerm } from './http';

function badRequestBody(run: () => unknown): unknown {
  try {
    run();
  } catch (e) {
    return e instanceof BadRequestException ? e.getResponse() : e;
  }
  return null;
}

describe('lead http helpers (R-NFR-08)', () => {
  it('search text cannot inject PostgREST or() syntax', () => {
    expect(searchTerm('a,b),status.eq.lost')).toBe('a b  status.eq.lost');
    expect([searchTerm(' (*) '), searchTerm(undefined)]).toEqual([undefined, undefined]);
    expect(searchTerm('0501')).toBe('0501');
  });

});

describe('inbound contact helpers (R-LEAD-01, rule 7)', () => {
  it('reads a phone as E.164 and refuses one that is not a phone', () => {
    expect(e164Of('+966501234567')).toBe('+966501234567');
    expect(badRequestBody(() => e164Of('abc'))).toMatchObject({ code: 'invalid_phone' });
  });

  it('trims the name, a blank one is none, and keeps the message time', () => {
    const at = new Date('2026-01-05T10:00:00Z');
    expect(contactOf({ phone: 'x', name: '  name ', at })).toEqual({ name: 'name', at });
    expect(contactOf({ phone: 'x', name: '   ', at }).name).toBeNull();
    expect(contactOf({ phone: 'x', at }).name).toBeNull();
  });
});
