import { describe, expect, it } from 'vitest';
import type { MoneySaveMark, SentSave } from '../money-save.types';
import { repeatedMark } from '../repeated-mark';

const ME = Symbol('this form');
const OTHER = Symbol('an earlier form');

const save = (
  id: string,
  over: Partial<MoneySaveMark> & Pick<Partial<SentSave<object, object>>, 'status'> = {},
) => {
  const { status = 'error', form = OTHER, standing = 0 } = over;
  return { status, mark: { target: 'payment p1', clientRequestId: id, form, standing } };
};
const at = (standing: number | string) => ({ form: ME, standing });

/** The id that the press sends again. */
const repeatedId = (...press: Parameters<typeof repeatedMark>) =>
  repeatedMark(...press)?.clientRequestId ?? null;

describe('repeatedMark: the id a press sends again', () => {
  it('has none before the first press', () => {
    expect(repeatedId([], at(0))).toBeNull();
  });

  it('keeps the id of an unanswered save in its own form, whatever the server says by now', () => {
    expect(repeatedId([save('r1', { form: ME })], at(40))).toBe('r1');
  });

  it('keeps it in a later form while the server still says the same', () => {
    expect(repeatedId([save('r1')], at(0))).toBe('r1');
    expect(repeatedId([save('r1', { status: 'pending' })], at(0))).toBe('r1');
  });

  it('keeps it in a later form on another sum: only the server knows who moved that', () => {
    expect(repeatedId([save('r1')], at(40))).toBe('r1');
  });

  it('without twins another sum means that it was booked, and seen', () => {
    const noTwins = true;
    expect(repeatedId([save('r1')], { ...at(0), noTwins })).toBe('r1');
    expect(repeatedId([save('r1')], { ...at(40), noTwins })).toBeNull();
    expect(repeatedId([save('r1', { standing: '0' })], { ...at(0), noTwins })).toBeNull();
    const mine = save('r1', { form: ME });
    expect(repeatedId([mine], { ...at(40), noTwins })).toBe('r1');
  });

  it('starts a new payment after a booked one, in the same form too', () => {
    expect(repeatedId([save('r1', { status: 'success', form: ME })], at(0))).toBeNull();
  });

  it('never goes back to an id whose first try was answered after its second', () => {
    const sent = [save('r1', { status: 'success' }), save('r1', { form: ME })];
    expect(repeatedId(sent, at(0))).toBeNull();
  });

  it('follows the last payment, not an older one still without an answer', () => {
    const sent = [save('r1'), save('r2', { standing: 40 })];
    expect(repeatedId(sent, at(40))).toBe('r2');
    expect(repeatedId(sent, { ...at(0), noTwins: true })).toBeNull();
  });

  it('goes back to the older one once the last is booked', () => {
    const sent = [save('r1'), save('r2', { status: 'success' })];
    expect(repeatedId(sent, at(40))).toBe('r1');
  });

  it('keeps the id a form follows, whatever the server says by now', () => {
    expect(repeatedId([save('r1')], { ...at(40), follows: ['r1'] })).toBe('r1');
  });

  it('keeps its own unanswered id although another form has paid the target since', () => {
    const mine = save('r1', { form: ME });
    expect(repeatedId([mine, save('r2', { status: 'success' })], at(60))).toBe('r1');
    expect(repeatedId([mine, save('r2')], at(60))).toBe('r1');
    expect(repeatedId([save('r1'), save('r2')], { ...at(40), follows: ['r1'] })).toBe('r1');
  });

  it('goes on from the last save of all once its own is booked', () => {
    const mine = save('r1', { form: ME, status: 'success' });
    expect(repeatedId([mine, save('r2', { standing: 40 })], at(40))).toBe('r2');
    expect(repeatedId([mine, save('r2', { status: 'success' })], at(40))).toBeNull();
  });

  it('names the sum that the first try was sent on', () => {
    const sent = [save('r1', { form: ME }), save('r2', { form: ME, standing: 40 })];
    expect(repeatedMark(sent, at(80))).toMatchObject({ clientRequestId: 'r2', standing: 40 });
  });
});
