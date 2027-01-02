import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it, vi } from 'vitest';
import { BUCKETS } from '@/common/storage/storage.paths';
import { DriveBackupBuckets } from './drive-backup.buckets';
import { DriveBackupSettings } from './drive-backup.settings';

const withPapers = (on: boolean) => ({ ...SETTING_DEFAULTS, hr_papers_backup: on });

function setup(all = vi.fn().mockResolvedValue(SETTING_DEFAULTS)) {
  const buckets = new DriveBackupBuckets(new DriveBackupSettings({ all }));
  const leftOut = async () => {
    const copied = await buckets.tonight();
    return Object.values(BUCKETS).filter((bucket) => !copied.includes(bucket));
  };
  return { all, leftOut };
}

describe('the buckets of a backup night (docs/45 §5)', () => {
  it('leave staff papers out until the academy asks for them', async () => {
    expect(await setup().leftOut()).toEqual(['recordings', 'staff-papers']);
  });

  it('take staff papers in while the setting is on, recordings never (REC-4)', async () => {
    const t = setup(vi.fn().mockResolvedValue(withPapers(true)));
    expect(await t.leftOut()).toEqual(['recordings']);
  });

  it('follow the setting from one night to the next', async () => {
    const t = setup(
      vi.fn().mockResolvedValueOnce(withPapers(true)).mockResolvedValue(withPapers(false)),
    );
    expect(await t.leftOut()).toEqual(['recordings']);
    expect(await t.leftOut()).toEqual(['recordings', 'staff-papers']);
    expect(t.all).toHaveBeenCalledTimes(2);
  });

  it('leave staff papers out when the setting cannot be read; the rest is copied', async () => {
    const t = setup(vi.fn().mockRejectedValue(new Error('settings read failed')));
    expect(await t.leftOut()).toEqual(['recordings', 'staff-papers']);
  });
});
