import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import {
  BOSS,
  genderRule,
  turnedOn,
} from '@/modules/teaching/scheduling/gender-rule/testing/gender-rule.fakes';

const looser = { on: false, seen: true, confirmed: true };

describe('what follows a changed rule is never lost in silence', () => {
  let error: MockInstance<Logger['error']>;
  beforeEach(() => {
    error = vi.spyOn(Logger.prototype, 'error').mockReturnValue(undefined);
  });
  afterEach(() => error.mockRestore());

  const said = () => error.mock.calls.map(([line]) => line);

  it('a log line that cannot be written stands in the error log, and the event still goes', async () => {
    const { service, audit, announced } = genderRule({ rows: [turnedOn()] });
    audit.record.mockRejectedValueOnce(new Error('no log'));
    await service.save(looser, BOSS);
    expect(said()).toEqual([expect.stringContaining('no log')]);
    expect(announced).toEqual([BOSS]);
  });

  it('an event that cannot be sent stands there too, and the log line is written', async () => {
    const { service, events, logged } = genderRule({ rows: [turnedOn()] });
    events.changed.mockRejectedValueOnce(new Error('no event'));
    await service.save(looser, BOSS);
    expect(said()).toEqual([expect.stringContaining('no event')]);
    expect(logged).toHaveLength(1);
  });

  it('says nothing when both are written', async () => {
    await genderRule({ rows: [turnedOn()] }).service.save(looser, BOSS);
    expect(said()).toEqual([]);
  });
});
