import { expect, it, vi } from 'vitest';
import { salesScheduleView } from '@/features/sales/sales/schedule/period';
import { adminScheduleView } from '@/features/teaching/schedule/view';
import { teacherScheduleView } from '@/features/teaching/teacher/schedule/teacher-schedule-view';

// Texts as browsers kept them before the names stood in one table. A store reads its text when its
// module loads, so the texts are there before the imports.
const texts = vi.hoisted(() => {
  const kept = {
    'ab.schedule.admin':
      '{"state":{"period":"month","dayStyle":"compact","weekStyle":"calendar"},"version":1}',
    'ab.schedule.sales':
      '{"state":{"period":"week","dayStyle":"compact","weekStyle":"table"},"version":1}',
    'ab.schedule.teacher':
      '{"state":{"period":"day","dayStyle":"compact","weekStyle":"table"},"version":1}',
  };
  for (const [name, text] of Object.entries(kept)) localStorage.setItem(name, text);
  return kept;
});

it.each([
  ['ab.schedule.admin', adminScheduleView],
  ['ab.schedule.sales', salesScheduleView],
  ['ab.schedule.teacher', teacherScheduleView],
] as const)('a browser opens %s as it was left', (name, view) => {
  expect(view.getState()).toMatchObject(JSON.parse(texts[name]).state);
  expect(localStorage.getItem(name)).toBe(texts[name]);
});
