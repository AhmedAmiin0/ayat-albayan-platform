import type { CoverRow } from '@ab/shared';
import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  familyReadsText,
  rowStates,
  toldText,
  type RowDraft,
} from '@/features/teaching/schedule/stand-in/decisions';
import {
  HALA,
  HUDA,
  LAYAN,
  LEAVE,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';

const S = t.hr.standIn;
const stateOf = (row: CoverRow, draft?: RowDraft) => {
  const drafts = draft ? { [row.lesson.id]: draft } : {};
  const [state] = rowStates([row], { drafts, timeOffId: LEAVE });
  if (!state) throw new Error('no row');
  return state;
};
const toldOf = (row: CoverRow, draft?: RowDraft) => toldText(stateOf(row, draft));
const readOf = (row: CoverRow, draft?: RowDraft) => familyReadsText(stateOf(row, draft));

const REGULAR = {
  ...{ ...OMAR, avatar_url: null, is_regular: true },
  ...{ taught_before: true, has_login: true },
};
const givenBack: CoverRow = { ...YUSUF, proposed: REGULAR };
/** A lesson a stand-in holds now; its own teacher is Huda. */
const held: CoverRow = {
  ...YUSUF,
  lesson: { ...YUSUF.lesson, regular_teacher: { ...YUSUF.lesson.teacher, ...HUDA } },
};

describe('who is told, under the choice (docs/83 §5.7)', () => {
  it.each(['stand_in', 'move', 'cancel', 'keep'] as const)('%s says who', (choice) => {
    expect(toldOf(YUSUF, { choice })).toBe(S.told[choice]);
  });

  it('a lesson given back to its own teacher tells the one who had it', () => {
    expect(toldOf(givenBack)).toBe(S.toldGivenBack);
    expect(toldOf(held, { choice: 'stand_in', person: { ...HUDA, has_login: true } })).toBe(
      S.toldGivenBack,
    );
    expect(toldOf(held, { choice: 'stand_in', person: { ...OMAR, has_login: true } })).toBe(
      S.told.stand_in,
    );
  });

  it('a row that will not be saved says what is missing, never that anybody is told', () => {
    expect(toldOf(HALA, { choice: 'stand_in' })).toBe(S.web.missing.person);
    expect(toldOf(LAYAN, { choice: 'stand_in', person: HUDA })).toBe(S.web.missing.answer);
  });

  it('a teacher without an account is phoned, never «told»', () => {
    const silent = { ...OMAR, has_login: false };
    expect(toldOf(YUSUF, { choice: 'stand_in', person: silent })).toContain(OMAR.name);
    expect(toldOf(YUSUF, { choice: 'stand_in', person: silent })).toContain('هاتفيًا');
    const away = { ...YUSUF, teacher_has_login: false };
    expect(toldOf(away)).toContain(YUSUF.lesson.teacher.display_name_ar);
    expect(toldOf(away, { choice: 'keep' })).toContain(S.noAccount.keep);
    expect(toldOf({ ...away, started: true }, { choice: 'keep' })).toBe(S.web.started.toldKeep);
    const missing = { ...HALA, teacher_has_login: false };
    expect(toldOf(missing, { choice: 'stand_in' })).toBe(S.web.missing.person);
  });

  it('once the hour has come nobody is told of «as usual» nor of a cancel', () => {
    const started = { ...YUSUF, started: true, proposed: null };
    expect(toldOf(started, { choice: 'keep' })).toBe(S.web.started.toldKeep);
    expect(toldOf(started, { choice: 'cancel' })).toBe(S.toldStartedCancel);
    expect(toldOf(started)).toBeNull();
  });
});

describe('what the family reads', () => {
  it('names the student, the day and the stand-in, this time only', () => {
    const text = readOf(YUSUF);
    expect(text).toMatch(/^تصل إلى الأسرة/);
    expect(text).toContain('يوسف أحمد');
    expect(text).toContain('الأحد 17 يناير');
    expect(text).toContain(OMAR.name);
    expect(text).toContain('هذه المرة فقط');
    expect(text).not.toMatch(/[{}]/);
  });

  it('a lesson given back is not «this time only»', () => {
    expect(readOf(givenBack)).toContain(OMAR.name);
    expect(readOf(givenBack)).not.toContain('هذه المرة فقط');
    expect(readOf(held, { choice: 'stand_in', person: HUDA })).not.toContain('هذه المرة فقط');
  });

  it('of several students each family reads only its own', () => {
    const students = [...YUSUF.lesson.students, ...HALA.lesson.students];
    const text = readOf({ ...YUSUF, lesson: { ...YUSUF.lesson, students } });
    expect(text).toContain('كل أسرة');
    expect(text).toContain('يوسف أحمد');
    expect(text).not.toContain('حلا ناصر');
  });

  it('the day is the one where the family lives', () => {
    const students = YUSUF.lesson.students.map((s) => ({ ...s, tz: 'Pacific/Auckland' }));
    expect(readOf({ ...YUSUF, lesson: { ...YUSUF.lesson, students } })).toContain(
      'الاثنين 18 يناير',
    );
  });

  it('only a stand-in has such a message', () => {
    expect(readOf(YUSUF, { choice: 'cancel' })).toBeNull();
    expect(readOf(LAYAN, { choice: 'stand_in', person: HUDA })).toBeNull();
  });
});
