import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { lessonFileKeys } from '../lesson-files.keys';

describe('lessonFileKeys', () => {
  it('keeps the key shapes the lesson files already cache under', () => {
    expect(lessonFileKeys.all).toEqual(['lesson-files']);
    expect(lessonFileKeys.ofLesson('l1')).toEqual(['lesson-files', 'l1']);
  });

  it('refreshes every lesson files read after a write, and no lesson read', async () => {
    const client = new QueryClient();
    client.setQueryData(lessonFileKeys.ofLesson('l1'), []);
    client.setQueryData(['lessons', 'l1'], {});
    await client.invalidateQueries({ queryKey: lessonFileKeys.all, refetchType: 'none' });
    expect(client.getQueryState(lessonFileKeys.ofLesson('l1'))?.isInvalidated).toBe(true);
    expect(client.getQueryState(['lessons', 'l1'])?.isInvalidated).toBe(false);
  });
});
