import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { typedBookTextSchema } from '../typed-book.schemas';

// A typed book's text as staff and family app builds with the closed schemas read it.
const verse = z.strictObject({ n: z.int().min(1).max(999), sadr: z.string(), ajuz: z.string() });
const INSTALLED = z.object({
  book_id: z.uuid(),
  version: z.string(),
  book: z.strictObject({
    title: z.string(),
    author: z.string(),
    died_hijri: z.int().min(1).max(1500),
    source_urls: z.array(z.url({ protocol: /^https$/u })).min(1),
    chapters: z.array(z.strictObject({ title: z.string(), verses: z.array(verse).min(1) })).min(1),
  }),
});

const answer = {
  book_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  version: 'c'.repeat(64),
  book: {
    title: 'كتاب',
    author: 'مؤلف',
    died_hijri: 800,
    source_urls: ['https://example.org/a'],
    chapters: [{ title: 'باب', verses: [{ n: 1, sadr: 'قَالَ الْإِمَامُ', ajuz: 'وَهُوَ الْعَالِمُ' }] }],
  },
};

describe('a typed book between an api and an app of different age', () => {
  it('an installed app reads what the api sends today', () => {
    expect(INSTALLED.parse(typedBookTextSchema.parse(answer))).toEqual(answer);
  });

  it('reads an answer that has grown', () => {
    expect(typedBookTextSchema.parse(grownAnswer(answer))).toEqual(answer);
  });
});
