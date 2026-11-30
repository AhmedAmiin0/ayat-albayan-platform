import { describe, expect, it } from 'vitest';
import { runningBuild, shortUpdateId } from '../build-info';

const ID = '9f3c2a17-aaaa-4bbb-8ccc-1234567890ab';

describe('shortUpdateId: the first 8 characters of the running update id', () => {
  it('keeps 8 characters', () => {
    expect(shortUpdateId(ID)).toBe('9f3c2a17');
  });

  it('is null for the embedded bundle (no id, or an empty one)', () => {
    expect(shortUpdateId(null)).toBeNull();
    expect(shortUpdateId(undefined)).toBeNull();
    expect(shortUpdateId('')).toBeNull();
  });
});

describe('runningBuild: what the version row shows', () => {
  it('an OTA update: its short id and date', () => {
    const createdAt = new Date('2026-11-28T09:30:00Z');
    expect(runningBuild({ version: '0.8.0', buildNumber: '12', updateId: ID, createdAt })).toEqual({
      version: '0.8.0',
      buildNumber: '12',
      updateId: '9f3c2a17',
      createdAt,
    });
  });

  it('the embedded bundle has no update id and no date, even when a date is given', () => {
    const input = { version: '0.8.0', buildNumber: '12', updateId: null, createdAt: new Date(0) };
    const run = runningBuild(input);
    expect(run.updateId).toBeNull();
    expect(run.createdAt).toBeNull();
  });

  it('a missing version or build number reads as an empty string, not as "undefined"', () => {
    const input = { version: null, buildNumber: undefined, updateId: null, createdAt: null };
    const run = runningBuild(input);
    expect([run.version, run.buildNumber]).toEqual(['', '']);
  });

  it('an update without a date keeps its id and has a null date', () => {
    const run = runningBuild({ version: '1', buildNumber: '2', updateId: ID, createdAt: null });
    expect([run.updateId, run.createdAt]).toEqual(['9f3c2a17', null]);
  });
});
