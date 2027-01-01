import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { feedbackFormViewSchema } from './feedback-views';

// A frozen copy of the schema that open pages and installed clients read this answer with, before
// the number left it. Copied, never imported: it must not change with the contract.
const installedFormViewSchema = z.object({
  teacherName: z.string(),
  kind: z.enum(['trial', 'subscription']),
  contactPhone: z.string(),
  alreadySubmitted: z.boolean(),
});

const BASE = { teacherName: 'أبرار', kind: 'trial', alreadySubmitted: false };

describe('the public review form, across versions', () => {
  it('an installed client reads the new answer: an empty number, the masked one ignored', () => {
    const answer = feedbackFormViewSchema.parse({
      ...BASE,
      contactPhone: '',
      contactPhoneMasked: '••••67',
    });
    expect(answer).toHaveProperty('contactPhoneMasked', '••••67');
    expect(installedFormViewSchema.parse(answer)).toEqual({ ...BASE, contactPhone: '' });
  });

  it('a new client reads the old answer, which has no masked number', () => {
    const answer = installedFormViewSchema.parse({ ...BASE, contactPhone: '+201000000123' });
    expect(feedbackFormViewSchema.parse(answer)).toEqual(answer);
  });
});
