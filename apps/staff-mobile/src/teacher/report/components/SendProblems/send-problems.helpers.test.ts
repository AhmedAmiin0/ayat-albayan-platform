import { ApiError, t } from '@ab/mobile-kit';
import { problemLines } from './send-problems.helpers';

const NONE = { problem: null, error: null, block: null };
const cancelled = new ApiError(409, { code: 'lesson_cancelled' });

describe('problemLines: why a report cannot be sent', () => {
  it('nothing wrong: no line', () => {
    expect(problemLines(NONE)).toEqual([]);
  });

  it('the check before sending, in its words; one without words says the general line', () => {
    const words = t.reports.error;
    expect(problemLines({ ...NONE, problem: 'missing_attendance' })).toEqual([
      words.missing_attendance,
    ]);
    expect(problemLines({ ...NONE, problem: 'no_such_key' })).toEqual([t.common.error]);
  });

  it('no connection: the report was not sent', () => {
    expect(problemLines({ ...NONE, error: new Error('down') })).toEqual([t.reports.offlineNotSent]);
  });

  it('a lesson called off is the refusal and the block: said once, other reasons beside it', () => {
    const both = { error: cancelled, block: 'lesson_cancelled' } as const;
    const words = t.reports.error;
    expect(problemLines({ ...NONE, ...both })).toEqual([words.lesson_cancelled]);
    expect(problemLines({ ...both, problem: 'missing_attendance' })).toEqual([
      words.missing_attendance,
      words.lesson_cancelled,
    ]);
  });
});

test('words typed over a newer report: that is said instead of «send it again»', () => {
  const lost = new TypeError('Network request failed');
  const held = { overtaken: true, late: false };
  expect(problemLines({ problem: null, error: lost, block: null, held })).toEqual([
    t.reports.overtaken,
  ]);
});

test('the time to edit ended over typed words: that alone is said', () => {
  const held = { overtaken: true, late: true };
  expect(problemLines({ problem: null, error: null, block: null, held })).toEqual([
    t.reports.editLate,
  ]);
});
