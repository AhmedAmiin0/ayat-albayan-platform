import { learnServerTime } from '@ab/client-core';
import { todayDay } from '@/assistants/terms/terms-form/terms-form';
import { signedStaleTime } from '@/inbox/messages/hooks/thread-file';
import { leadAge } from '@/inbox/shared/format';
import { utcToday } from '@/student-file/recordings/recording-filters';
import { currentMonth, summaryYears, yearRange } from '@/finance/shared/month';

// The phone says 31 December, 23:30 in Riyadh; the API's Date header says 1 January, 01:30.
const DEVICE = Date.parse('2026-12-31T20:30:00.000Z');
const SERVER = 'Thu, 31 Dec 2026 22:30:00 GMT';

beforeEach(() => {
  jest.useFakeTimers({ now: DEVICE });
  learnServerTime(SERVER, DEVICE);
});

afterEach(() => {
  learnServerTime(new Date(DEVICE).toUTCString(), DEVICE);
  jest.useRealTimers();
});

describe('staff-mobile helpers read the server clock (docs/57 R16)', () => {
  it('the finance month and the summary years follow the server', () => {
    expect(currentMonth()).toBe('2027-01');
    expect(summaryYears()[0]).toBe('2027');
  });

  it('the current year ends on the server day', () => {
    expect(yearRange('2027')).toEqual({ from: '2027-01-01', to: '2027-01-01' });
  });

  it('a terms start day defaults to the server day in Riyadh', () => {
    expect(todayDay()).toBe('2027-01-01');
  });

  it('the recordings presets end on the server UTC day', () => {
    expect(utcToday()).toBe('2026-12-31');
    learnServerTime('Fri, 01 Jan 2027 00:30:00 GMT', DEVICE);
    expect(utcToday()).toBe('2027-01-01');
  });

  it('a lead age counts from the server time', () => {
    const created = '2026-12-31T21:30:00.000Z';
    expect(leadAge(created)).toBe(leadAge(created, new Date('2026-12-31T22:30:00.000Z')));
    expect(leadAge(created)).not.toBe(leadAge(created, new Date(DEVICE)));
  });

  it('a signed URL stays fresh until its server expiry less the margin', () => {
    const file = { expires_at: '2026-12-31T23:30:00.000Z' };
    expect(signedStaleTime(file)).toBe(55 * 60_000);
  });
});
