import { coursePauseRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { checkedRouteForm } from '..';

const route = coursePauseRoutes.until;
const formApi = { fieldInfo: { untilDate: { instance: {} } } };
const noIssues = () => [];
const toBody = (value: { untilDate: string }) => ({ untilDate: value.untilDate || null });

function submit(untilDate: string, send = vi.fn().mockResolvedValue(undefined)) {
  const options = checkedRouteForm({
    route,
    defaultValues: { untilDate: '' },
    send,
    check: noIssues,
    toBody,
  });
  return { send, errors: options.validators.onSubmitAsync({ value: { untilDate }, formApi }) };
}

describe('checkedRouteForm toBody', () => {
  it('checks and sends the body made from the values: an empty date is none', async () => {
    const { send, errors } = submit('');
    expect(await errors).toBeUndefined();
    expect(send).toHaveBeenCalledWith({ untilDate: null });
  });

  it("puts the body's issues under the field of the same name", async () => {
    const { send, errors } = submit('2026-13-40');
    expect(Object.keys((await errors)?.fields ?? {})).toEqual(['untilDate']);
    expect(send).not.toHaveBeenCalled();
  });
});
