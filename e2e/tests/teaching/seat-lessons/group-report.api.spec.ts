import { expect, test } from '@playwright/test';
import { outcomeOf, runningGroup, sendReport } from '../../../support/teaching/seat-lessons';

// R-GRP-04. The reports of a group's children, one by one, against the real api and database: a
// child who was away says nothing about the lesson of the others, whichever report comes first.

const TAG = String(Date.now()).slice(-6);
const AWAY = { attendance: 'absent', chargeable: false };
const CAME = { attendance: 'on_time', chargeable: false };

test.describe('the reports of the children of a group', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test('the absent child first: the lesson stays open until a child came', async ({ request }) => {
    const group = await runningGroup(`a${TAG}`);
    const { lesson, first, second } = group;
    await sendReport(request, group, { child: first, attendance: 'absent' });
    expect(await outcomeOf(lesson)).toEqual({
      status: 'scheduled',
      children: { [first]: AWAY, [second]: { attendance: null, chargeable: false } },
      pays: null,
    });
    await sendReport(request, group, { child: second, attendance: 'on_time' });
    expect(await outcomeOf(lesson)).toEqual({
      status: 'completed',
      children: { [first]: AWAY, [second]: CAME },
      pays: '50.00',
    });
  });

  test('every child away: the last report closes the lesson, nobody confirms it', async ({
    request,
  }) => {
    const group = await runningGroup(`c${TAG}`);
    const { lesson, first, second } = group;
    await sendReport(request, group, { child: first, attendance: 'absent' });
    await sendReport(request, group, { child: second, attendance: 'absent' });
    expect(await outcomeOf(lesson)).toMatchObject({
      status: 'no_show',
      children: { [first]: AWAY, [second]: AWAY },
    });
  });

  test('the absent child last: the lesson and its pay stay', async ({ request }) => {
    const group = await runningGroup(`b${TAG}`);
    const { lesson, first, second } = group;
    await sendReport(request, group, { child: second, attendance: 'on_time' });
    await sendReport(request, group, { child: first, attendance: 'absent' });
    expect(await outcomeOf(lesson)).toEqual({
      status: 'completed',
      children: { [first]: AWAY, [second]: CAME },
      pays: '50.00',
    });
  });
});
