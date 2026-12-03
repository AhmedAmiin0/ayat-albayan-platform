import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentKindSwitch } from './StudentKindSwitch';

const L = t.studentLists;
const S = t.enums.studentStatus;
const COUNTS = {
  new: 1,
  trial: 4,
  pending_subscription: 2,
  active: 30,
  pending_renewal: 3,
  expired: 1,
  paused: 5,
  churned: 2,
};
const TRIAL_KIND = 'new,trial,pending_subscription';

function show(status: string | undefined, counts?: typeof COUNTS) {
  const onChange = vi.fn();
  render(<StudentKindSwitch status={status} counts={counts} onChange={onChange} />);
  const group = screen.getByRole('group', { name: L.kinds });
  const seg = (label: string) => within(group).getByRole('button', { name: new RegExp(`^${label}`) });
  return { onChange, group, seg };
}

const pressed = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent);

const RENEWAL_KIND = 'pending_renewal,expired';
const STOPPED_KIND = 'paused,churned';
const labels = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button')
    .map((b) => b.textContent);
const ORDER = [L.all, L.active, L.trial, S.pending_renewal, S.churned];
/** The segment texts for counts in the order all, active, trial, renewal, stopped. */
const segs = (counts: readonly number[]) => ORDER.map((label, i) => `${label}${counts[i] ?? ''}`);

describe('StudentKindSwitch: every status in one segment, so the segments add up to «الكل»', () => {
  it('no status param: «الكل» pressed; segments all, active, trial, renewal, stopped', () => {
    const { group } = show(undefined, COUNTS);
    expect(labels(group)).toEqual(segs([48, 30, 7, 4, 7]));
    expect(pressed(group)).toEqual([`${L.all}48`]);
  });

  it('?status=active presses «مشترك»', () => {
    expect(pressed(show('active').group)).toEqual([L.active]);
  });

  it('?status=new,trial,pending_subscription presses «تجريبي», in any order', () => {
    expect(pressed(show('pending_subscription,new,trial').group)).toEqual([L.trial]);
  });

  it('another combination (trial alone / trial,active) presses none', () => {
    expect(pressed(show('trial').group)).toEqual([]);
    cleanup();
    expect(pressed(show('trial,active').group)).toEqual([]);
  });

  it('package ended (pending_renewal, expired) is its own segment, pressed in any order', () => {
    const none = { new: 0, trial: 0, pending_subscription: 0, active: 0 };
    const { group } = show('expired,pending_renewal', { ...COUNTS, ...none });
    expect(labels(group)).toEqual(segs([11, 0, 0, 4, 7]));
    expect(pressed(group)).toEqual([`${S.pending_renewal}4`]);
  });

  it('?status=paused,churned presses «stopped»; paused alone presses none', () => {
    expect(pressed(show(STOPPED_KIND).group)).toEqual([S.churned]);
    cleanup();
    expect(pressed(show('paused').group)).toEqual([]);
  });

  it('only expired students outside active and trial: the segments still add up to «الكل»', () => {
    const only = { ...COUNTS, new: 0, trial: 1, pending_subscription: 0, active: 2 };
    const expiredOnly = { ...only, pending_renewal: 0, expired: 3, paused: 0, churned: 0 };
    expect(labels(show(undefined, expiredOnly).group)).toEqual(segs([6, 2, 1, 3, 0]));
  });

  it('a click writes the status filter: the kind, or blank for «الكل»', () => {
    const { onChange, seg } = show('trial,active', COUNTS);
    fireEvent.click(seg(L.trial));
    expect(onChange).toHaveBeenLastCalledWith(TRIAL_KIND);
    fireEvent.click(seg(L.active));
    expect(onChange).toHaveBeenLastCalledWith('active');
    fireEvent.click(seg(S.pending_renewal));
    expect(onChange).toHaveBeenLastCalledWith(RENEWAL_KIND);
    fireEvent.click(seg(S.churned));
    expect(onChange).toHaveBeenLastCalledWith(STOPPED_KIND);
    fireEvent.click(seg(L.all));
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('no counts while loading or when an answer is not counts', () => {
    const { group } = show('paused', { trial: 1, active: 2 } as unknown as typeof COUNTS);
    expect(pressed(group)).toEqual([]);
    expect(labels(group)).toEqual([L.all, `${L.active}2`, L.trial, S.pending_renewal, S.churned]);
  });
});
