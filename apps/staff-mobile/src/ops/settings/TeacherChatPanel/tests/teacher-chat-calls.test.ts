import { teacherChatRoutes } from '@ab/shared';
import { teacherChatQuery } from '@/ops/settings/TeacherChatPanel/teacher-chat-calls';

test('the panel reads GET /admin/teacher-chat through its route key', () => {
  expect(teacherChatQuery.queryKey).toStrictEqual(teacherChatRoutes.view.key.of({}));
});
