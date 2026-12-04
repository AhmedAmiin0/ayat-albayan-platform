import { t } from '@ab/mobile-kit';
import {
  countsLine,
  KIND_EMPTY,
  kindCounts,
  kindPills,
  presetKind,
} from '@/core/lib/students/student-kinds';

const L = t.studentLists;
const S = t.enums.studentStatus;

test('the pills: every kind in order, all last, a count only when known', () => {
  expect(kindPills({ active: 3, renewal: 2, all: 5 })).toEqual([
    { value: 'active', label: L.active, count: 3 },
    { value: 'trial', label: L.trial },
    { value: 'renewal', label: S.pending_renewal, count: 2 },
    { value: 'stopped', label: S.churned },
    { value: 'all', label: L.all, count: 5 },
  ]);
});

test('«مشترك n · تجريبي n» of a teacher', () => {
  expect(countsLine({ active_count: 7, trial_count: 0 })).toBe(
    L.counts.replace('{active}', '7').replace('{trial}', '0'),
  );
});

test('the preset kind: the status param when the switch has it, else «مشترك»', () => {
  expect(presetKind(undefined)).toBe('active');
  expect(presetKind('')).toBe('active');
  expect(presetKind('trial')).toBe('trial');
  expect(presetKind('active')).toBe('active');
  expect(presetKind('paused,churned')).toBe('stopped');
  expect(presetKind('paused')).toBe('active');
  expect(presetKind('all')).toBe('all');
  expect(presetKind('nonsense')).toBe('active');
  expect(presetKind('new,trial,pending_subscription')).toBe('trial');
  expect(presetKind('pending_renewal,expired')).toBe('renewal');
  expect(presetKind('renewal')).toBe('renewal');
});

test('the switch counts: each kind sums its statuses and the kinds add up to «الكل»', () => {
  const counts = {
    new: 1,
    trial: 2,
    pending_subscription: 3,
    active: 4,
    pending_renewal: 5,
    expired: 6,
    paused: 7,
    churned: 8,
  };
  expect(kindCounts(counts)).toEqual({ active: 4, trial: 6, renewal: 11, stopped: 15, all: 36 });
  expect(kindCounts({ ...counts, new: undefined })).toEqual({
    active: 4,
    trial: undefined,
    renewal: 11,
    stopped: 15,
    all: undefined,
  });
  expect(kindCounts(undefined)).toEqual({
    active: undefined,
    trial: undefined,
    renewal: undefined,
    stopped: undefined,
    all: undefined,
  });
});

test('each kind has its own empty line', () => {
  expect(KIND_EMPTY).toEqual({
    active: L.emptyActive,
    trial: L.emptyTrial,
    renewal: L.emptyAll,
    stopped: L.emptyAll,
    all: L.emptyAll,
  });
});
