import { lessonTarget } from '@/links/lesson-target';

const LESSON = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';
const href = (student: string) => `/lesson/${LESSON}?student=${student}`;
const base = { lessonId: LESSON, children: [], pending: false };

describe('lessonTarget: which child a lesson link opens', () => {
  it('a malformed id is invalid before anything is read', () => {
    expect(lessonTarget({ ...base, lessonId: 'nope', studentIds: ['s1'] })).toEqual({
      phase: 'invalid',
    });
  });

  it('waits for the login and for the children reads', () => {
    expect(lessonTarget({ ...base, studentIds: undefined })).toEqual({ phase: 'loading' });
    const two = { ...base, studentIds: ['s1', 's2'], pending: true };
    expect(lessonTarget(two)).toEqual({ phase: 'loading' });
  });

  it('one child (or a student login) opens straight away, no reads', () => {
    expect(lessonTarget({ ...base, studentIds: ['s1'] })).toEqual({
      phase: 'open',
      href: href('s1'),
    });
  });

  it('two children: the one whose lessons or sent reports hold the lesson', () => {
    const children = [
      { studentId: 's1', lessonIds: ['other'] },
      { studentId: 's2', lessonIds: [LESSON] },
    ];
    expect(lessonTarget({ ...base, studentIds: ['s1', 's2'], children })).toEqual({
      phase: 'open',
      href: href('s2'),
    });
  });

  it("no child holds it, or the login has none: invalid (unknown, another family's)", () => {
    const children = [{ studentId: 's1', lessonIds: [] }];
    expect(lessonTarget({ ...base, studentIds: ['s1', 's2'], children })).toEqual({
      phase: 'invalid',
    });
    expect(lessonTarget({ ...base, studentIds: [] })).toEqual({ phase: 'invalid' });
  });
});
