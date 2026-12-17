import { describe, expect, it } from 'vitest';
import { lessonBookSchema } from '../schedule/books';
import { aLibraryBook } from './lesson-books';

describe('aLibraryBook', () => {
  it('builds rows the library schema accepts, one per step', () => {
    const rows = [
      aLibraryBook().build(),
      aLibraryBook().ready(12).build(),
      aLibraryBook().failed('الملف محمي أو تالف').disabled().build(),
      aLibraryBook().chosen(['c1000000-0000-4000-8000-000000000001']).build(),
      aLibraryBook().ownedBy('c1000000-0000-4000-8000-000000000001').build(),
    ];
    for (const row of rows) expect(lessonBookSchema.parse(row)).toEqual(row);
    expect(rows[1]).toMatchObject({ status: 'ready', page_count: 12 });
    expect(rows[2]).toMatchObject({ status: 'failed', enabled: false });
    expect(rows[3]?.audience).toBe('chosen');
  });

  it('gives each build its own copy', () => {
    const builder = aLibraryBook();
    expect(builder.build()).not.toBe(builder.build());
  });
});
