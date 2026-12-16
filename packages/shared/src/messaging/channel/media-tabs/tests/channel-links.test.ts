import { describe, expect, it } from 'vitest';
import { channelLinksOf, CHANNEL_LINKS_MAX } from '../channel-links';

describe('the links of a chat message (saved media «الروابط»)', () => {
  it('finds every http and https link in the text, in order', () => {
    const body = 'راجع https://quran.com/1 ثم http://example.org/a?b=1#c';
    expect(channelLinksOf(body)).toEqual(['https://quran.com/1', 'http://example.org/a?b=1#c']);
  });

  it('drops the sentence punctuation that follows a link, Arabic too', () => {
    const body = 'الرابط (https://a.example/x). ثم https://b.example/y، و https://c.example/z؟';
    expect(channelLinksOf(body)).toEqual([
      'https://a.example/x',
      'https://b.example/y',
      'https://c.example/z',
    ]);
  });

  it('no link, a bare domain or another scheme: none', () => {
    expect(channelLinksOf('السلام عليكم')).toEqual([]);
    expect(channelLinksOf('quran.com ftp://x.example javascript:alert(1)')).toEqual([]);
    expect(channelLinksOf('')).toEqual([]);
  });

  it('a link sent twice counts once; never more than the cap', () => {
    expect(channelLinksOf('https://a.example https://a.example')).toEqual(['https://a.example']);
    const many = Array.from({ length: 30 }, (_, i) => `https://x.example/${i}`).join(' ');
    expect(channelLinksOf(many)).toHaveLength(CHANNEL_LINKS_MAX);
  });

  it('the scheme is matched in any case; a link that is not a valid URL is skipped', () => {
    expect(channelLinksOf('HTTPS://A.example/p')).toEqual(['HTTPS://A.example/p']);
    expect(channelLinksOf('https://')).toEqual([]);
  });
});
