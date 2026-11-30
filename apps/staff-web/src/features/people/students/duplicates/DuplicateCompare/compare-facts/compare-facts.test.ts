import { studentProfileFixture } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { EMPTY_STUDENT } from '@/features/people/students/create/create-student';
import { phoneFacts, profileFacts } from './compare-facts';

const profile = studentProfileFixture();
const typed = {
  ...EMPTY_STUDENT,
  guardianName: profile.guardian.name,
  guardianPhone: '00966501234567',
  program: profile.program,
};

describe('phoneFacts', () => {
  it('reads a typed international number as E.164 and says it was normalised', () => {
    expect(phoneFacts(typed, profile)).toEqual({
      e164: '+966501234567',
      normalized: true,
      existing: profile.guardian.phone_e164,
    });
  });

  it('keeps an unreadable number as typed and compares with it until the profile loads', () => {
    expect(phoneFacts({ ...typed, guardianPhone: '12' }, undefined)).toEqual({
      e164: '12',
      normalized: false,
      existing: '12',
    });
  });
});

describe('profileFacts', () => {
  it('has no results before the profile loads', () => {
    expect(profileFacts(typed, undefined)).toEqual({
      guardianMatch: undefined,
      programMatch: undefined,
      teacher: undefined,
    });
  });

  it('the same guardian and program match, and the teacher is named', () => {
    const facts = profileFacts(typed, profile);
    expect(facts).toMatchObject({ guardianMatch: 'same', programMatch: 'same' });
    expect(facts.teacher).toBeTruthy();
  });

  it('another program differs, and a student without a teacher names none', () => {
    const other = { ...profile, program: 'arabic' as const, teacher: null };
    expect(profileFacts({ ...typed, program: 'quran' }, other)).toMatchObject({
      programMatch: 'differs',
      teacher: undefined,
    });
  });
});
