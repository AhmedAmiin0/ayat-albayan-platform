import { describe, expect, expectTypeOf, it } from 'vitest';
import type { z } from 'zod';
import { type Gender, GENDERS, genderSchema } from '..';

describe('gender schema', () => {
  it('accepts each member of its tuple and nothing else', () => {
    expect(genderSchema.options).toEqual([...GENDERS]);
    expect(genderSchema.validate('girls')).toBe(false);
    expect(genderSchema.validate(null)).toBe(false);
  });

  it('gives the type of a gender', () => {
    expectTypeOf<z.infer<typeof genderSchema>>().toEqualTypeOf<Gender>();
  });
});
