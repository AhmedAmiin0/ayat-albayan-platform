import { lessonProposeRoutes } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import type { ApiIssue } from '@ab/core';
import { mappedRouteForm } from '..';

interface Draft {
  day: string;
  note: string;
}

const route = lessonProposeRoutes.propose;
const formApi = { fieldInfo: { day: { instance: {} }, note: { instance: {} } } };
const toBody = (value: Draft) => ({ startsAt: `${value.day}T10:00:00.000Z`, note: value.note });

const noIssues = (): ApiIssue[] => [];

function submit(value: Draft, check = noIssues) {
  const send = vi.fn().mockResolvedValue(undefined);
  const options = mappedRouteForm({
    route,
    defaultValues: { day: '', note: '' },
    send,
    toBody,
    check,
  });
  return { send, errors: options.validators.onSubmitAsync({ value, formApi }) };
}

describe('mappedRouteForm', () => {
  it('keeps values that are not the body and sends the parsed body they make', async () => {
    const { send, errors } = submit({ day: '2026-10-06', note: ' late ' });
    expect(await errors).toBeUndefined();
    expect(send).toHaveBeenCalledWith({ startsAt: '2026-10-06T10:00:00.000Z', note: 'late' });
  });

  it('shows a body issue no field holds on the form line and sends nothing', async () => {
    const { send, errors } = submit({ day: 'never', note: '' });
    const found = await errors;
    expect(found?.fields).toEqual({});
    expect(Object.keys(found?.form ?? {})).toEqual(['startsAt']);
    expect(send).not.toHaveBeenCalled();
  });

  it("runs the form's own check first", async () => {
    const check = (): ApiIssue[] => [
      { path: 'day', message: 'date_in_past', code: 'custom' },
    ];
    const { send, errors } = submit({ day: '2026-10-06', note: '' }, check);
    expect((await errors)?.fields.day?.[0]).toMatchObject({ message: 'date_in_past' });
    expect(send).not.toHaveBeenCalled();
  });

  it('checks nothing of its own when given no check', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const options = mappedRouteForm({ route, defaultValues: { day: '', note: '' }, send, toBody });
    const value = { day: '2026-10-07', note: '' };
    expect(await options.validators.onSubmitAsync({ value, formApi })).toBeUndefined();
    expect(send).toHaveBeenCalledOnce();
  });

  it('refuses values that make no body on the form line and sends nothing', async () => {
    const send = vi.fn();
    const options = mappedRouteForm({ route, defaultValues: 0, send, toBody: () => null });
    const found = await options.validators.onSubmitAsync({ value: 0, formApi });
    expect(Object.keys(found?.form ?? {})).toEqual(['']);
    expect(send).not.toHaveBeenCalled();
  });
});
