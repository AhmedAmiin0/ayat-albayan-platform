import type { AssistantView } from '@ab/schedule';
import { assistantsView } from '@/classroom/assistants/AssistantsSection/assistants-view';

const sara: AssistantView = { profile_id: 'p-sara', full_name: 'Sara' };
const huda: AssistantView = { profile_id: 'p-huda', full_name: 'Huda' };
const idle = { isError: false, isPending: false, isSuccess: false, data: undefined };
const done = (data: AssistantView[]) => ({ ...idle, isSuccess: true, data });

test('a failed read with nothing cached hides the section; one with a cache stays', () => {
  expect(assistantsView({ ...idle, isError: true }, null).hidden).toBe(true);
  expect(assistantsView({ ...idle, isError: true, data: [sara] }, null).hidden).toBe(false);
});

test('an empty success says none; a pending read says loading', () => {
  expect(assistantsView(done([]), null)).toMatchObject({ empty: true, loading: false, list: [] });
  expect(assistantsView({ ...idle, isPending: true }, null)).toMatchObject({
    loading: true,
    empty: false,
  });
});

test('the picker offers the free assistants only once the full list has loaded', () => {
  expect(assistantsView(done([sara]), done([sara, huda])).free).toEqual([huda]);
  expect(assistantsView(done([sara]), idle).free).toBeNull();
  expect(assistantsView(done([sara]), null).free).toBeNull();
});
