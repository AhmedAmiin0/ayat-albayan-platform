import { describe, expect, it } from 'vitest';
import { itemOf, ticketsOf } from '@/common/jobs/work/bullmq/tickets';

const KINDS = ['report.paper', 'probe.second'];

describe('tickets (docs/09 «Heavy work»)', () => {
  it('a ticket holds the item’s number and nothing else', () => {
    const [ticket] = ticketsOf([{ id: 41, kind: 'report.paper', tries: 0 }], KINDS);
    expect(ticket).toEqual({ id: 'w-41-0', data: { item: 41 }, rank: 1 });
  });

  it('the same item in its next try is another ticket; offered twice it is the same one', () => {
    const due = (tries: number) => ticketsOf([{ id: 41, kind: 'report.paper', tries }], KINDS);
    expect(due(0)).toEqual(due(0));
    expect(due(1)[0]?.id).toBe('w-41-1');
  });

  it('the first kind ranks first', () => {
    const due = [
      { id: 1, kind: 'probe.second', tries: 0 },
      { id: 2, kind: 'report.paper', tries: 0 },
    ];
    expect(ticketsOf(due, KINDS).map((t) => t.rank)).toEqual([2, 1]);
  });

  it.each([[{ item: 0 }], [{ item: '41' }], [{ item: 41, name: 'x' }], [null]])(
    'a note that is not one of ours is refused: %j',
    (data) => {
      expect(() => itemOf(data)).toThrow();
    },
  );

  it('reads the item of its own ticket', () => {
    expect(itemOf({ item: 41 })).toBe(41);
  });
});
