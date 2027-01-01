import type { TypedBook } from '@ab/shared';
import type { BookRow } from '@/modules/teaching/student-recordings/lesson-books/store';
import { VERSION } from './book.builder';

export const TYPED_ID = 'a7b10000-0000-4000-8000-000000000001';

/** A two-verse typed book in the shape of docs/books/*.json. */
export const aTypedBook = (): TypedBook => ({
  died_hijri: 1198,
  author: 'سليمان الجمزوري',
  title: 'تحفة الأطفال',
  source_urls: ['https://example.org/tuhfa'],
  chapters: [
    {
      title: 'المقدمة',
      verses: [
        { n: 1, ajuz: 'دَوْمًا سُلَيْمَانُ هُوَ الْجَمْزُورِي', sadr: 'يَقُولُ رَاجِي رَحْمَةِ الْغَفُورِ' },
        { n: 2, ajuz: 'مُحَمَّدٍ وَآلِهِ وَمَنْ تَلَا', sadr: 'الْحَمْدُ لِلَّهِ مُصَلِّيًا عَلَى' },
      ],
    },
  ],
});

/** A seeded typed book row: ready, no file, switched off until proofread. */
export const typedRow = (over: Partial<BookRow> = {}): BookRow => ({
  id: TYPED_ID,
  title: 'تحفة الأطفال',
  kind: 'text',
  status: 'ready',
  failure_reason: null,
  page_count: 1,
  version: VERSION,
  audience: 'all_teachers',
  owner_teacher_id: null,
  enabled: false,
  created_at: '2026-12-29T00:00:00+00:00',
  updated_at: '2026-12-29T00:00:00+00:00',
  source_path: null,
  files_path: null,
  lesson_book_teachers: [],
  ...over,
});
