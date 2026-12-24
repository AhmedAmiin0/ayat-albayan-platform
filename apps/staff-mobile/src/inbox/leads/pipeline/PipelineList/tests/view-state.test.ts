import { viewState } from '@/inbox/leads/pipeline/PipelineList/pipeline-list.helpers';

// Time words are measured from the server's now (rule 22): the list's own answer carries it
// while the board is still on its way; the phone's clock never decides.

const SERVER = '2026-12-30T08:00:00.000Z';
const list = { isError: false, isPending: false, hasData: true, at: 1 };
const time = { tz: 'Asia/Riyadh', cycle: '24' as const };

test("the list's server_now is the clock while the board has not come", () => {
  const state = viewState(
    { board: undefined, boardAt: 0, owner: 'all', list, listNow: SERVER },
    time,
  );
  expect(state.clock.now.toISOString()).toBe(SERVER);
});
