import { describe, expect, it } from 'vitest';
import { crmHandleSchema } from '..';

const handleOf = (handle: string): string | null => {
  const parsed = crmHandleSchema.safeParse({ channel: 'messenger', handle });
  return parsed.success ? parsed.data.handle : null;
};

describe('crmHandleSchema: one parser for typed and imported handles', () => {
  it.each([
    ['@Test.Page', 'test.page'],
    ['test_page-1', 'test_page-1'],
    ['a', 'a'],
    ['https://www.facebook.com/Test.Page/', 'test.page'],
    ['https://www.facebook.com/profile.php?id=100012345', '100012345'],
    ['facebook.com/profile.php?ref=x&id=42#about', '42'],
    ['https://instagram.com/test.handle/reels', 'test.handle'],
  ])('reads %j as %s', (raw, handle) => {
    expect(handleOf(raw)).toBe(handle);
  });

  it.each([
    'https://www.facebook.com/people/Test-Page/100012345',
    'facebook.com/share/abc',
    'https://facebook.com/groups/test',
    'https://facebook.com/pages/test/1',
    'https://www.instagram.com/p/AbC123/',
    'instagram.com/reel/AbC123',
    'instagram.com/reels/AbC123',
    'instagram.com/stories/test.handle/1',
    'facebook.com/profile.php',
  ])('refuses the link %j, which names no person', (raw) => {
    expect(handleOf(raw)).toBeNull();
  });

  it.each(['حساب', 'test page', 'test!page', 'test/page', '', '@'])('refuses %j', (raw) => {
    expect(handleOf(raw)).toBeNull();
  });
});
