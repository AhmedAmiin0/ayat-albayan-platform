import { LESSON_ROOM, MEETING_ROOM } from '@ab/client-core/books/testing';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { fromTeacher, liveRoom } from '../../../testing/share-room.fixture';
import { word } from '../../../testing/mushaf-stage.fixture';

const M = t.mushaf.meeting;
const LESSON_WORDS = /المعلم|الطالب|الطلاب|الحلقة|تقرير/;

// A leader's shared page is kept per room on the phone.
afterEach(() => AsyncStorage.clear());

/** The shared mushaf with one mark, a leader's pointer and the guests allowed to point. */
async function shared(role: JoinRole, target: RoomTarget = MEETING_ROOM) {
  const p = await liveRoom({ role, target });
  await fromTeacher(p, { t: 'open', on: true, p: 1 });
  await word('1:1:1');
  await fromTeacher(p, { t: 'perm', student: true });
  await fromTeacher(p, { t: 'mark', w: '1:2:2', k: 'mistake' });
  await fromTeacher(p, { t: 'point', w: '1:1:1' });
  return within(screen.getByTestId('mushaf-stage'));
}

describe('the shared mushaf in a meeting: no lesson, teacher, student or report (docs/82 §3)', () => {
  it.each(['teacher', 'admin', 'guest', 'guardian', 'assistant'] as const)(
    'for the role %s',
    async (role) => {
      const stage = await shared(role);
      expect(stage.queryAllByText(LESSON_WORDS)).toEqual([]);
      expect(stage.queryAllByLabelText(LESSON_WORDS)).toEqual([]);
    },
  );

  it('the leader reads who sees the page, who may point and whose marks these are', async () => {
    const stage = await shared('teacher');
    expect(stage.getByText(M.share.note)).toBeTruthy();
    expect(stage.getByText(M.perms.title)).toBeTruthy();
    expect(stage.getAllByLabelText(M.tools.title)).toHaveLength(2);
    expect(stage.getByText(M.perms.student)).toBeTruthy();
    expect(stage.getByText(M.marks.title.replace('{count}', '١'))).toBeTruthy();
  });

  it('a guest follows the shown page, and browses on their own', async () => {
    const stage = await shared('guest');
    expect(stage.getByText(M.studentHint)).toBeTruthy();
    await fireEvent.press(stage.getByRole('button', { name: M.follow.following }));
    expect(stage.getByRole('button', { name: M.follow.browsing })).toBeTruthy();
  });

  it('whoever watches is promised no report; the mark is said without a teacher', async () => {
    const stage = await shared('guardian');
    expect(stage.getByText(M.watch.note)).toBeTruthy();
    expect(stage.getByTestId('mushaf-watch-status')).toHaveTextContent(
      'علامة على «لِلَّهِ»: خطأ في الحفظ',
    );
  });

  it('a pointer carries the meeting’s names, seen, spoken and in the page’s notes', async () => {
    const stage = await shared('guardian');
    expect(stage.getByTestId('mushaf-tag-1:1:1')).toHaveTextContent(M.pointer.teacher);
    expect(stage.getByTestId('mushaf-page-notes')).toHaveTextContent(RegExp(M.pointer.teacher));
    expect((await word('1:1:1')).props.accessibilityLabel).toContain(M.pointer.teacher);
  });

  it('a lesson keeps its words', async () => {
    const stage = await shared('teacher', LESSON_ROOM);
    expect(stage.getByText(t.mushaf.share.note)).toBeTruthy();
    expect(stage.getByText(t.mushaf.perms.title)).toBeTruthy();
    expect(stage.getByText(t.mushaf.marks.title.replace('{count}', '١'))).toBeTruthy();
    expect(stage.getByTestId('mushaf-tag-1:1:1')).toHaveTextContent(t.mushaf.pointer.teacher);
  });
});
