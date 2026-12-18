import { describe, expect, it } from 'vitest';
import { hostOf, parseVideoLink, youtubeEmbedUrl } from '..';

const ID = 'dQw4w9WgXcQ';
const yt = { k: 'yt', id: ID };

describe('parseVideoLink: YouTube', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?feature=share&v=${ID}&t=30s`,
    `https://www.youtube.com/watch?v=${ID}&t=30s`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?t=30`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}?si=abc`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `HTTPS://WWW.YOUTUBE.COM/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `www.youtube.com/watch?v=${ID}`,
    `youtu.be/${ID}`,
    `   https://youtu.be/${ID}  \n`,
  ])('%s', (text) => {
    expect(parseVideoLink(text)).toEqual(yt);
  });

  it('refuses a YouTube link without a usable id', () => {
    expect(parseVideoLink('https://www.youtube.com/')).toBeNull();
    expect(parseVideoLink('https://www.youtube.com/watch?v=short')).toBeNull();
    expect(parseVideoLink('https://youtu.be/dQw4w9WgX/Q')).toBeNull();
    expect(parseVideoLink('https://youtu.be/dQw4w9W/XcQ')).toBeNull();
    expect(parseVideoLink('https://www.youtube.com/channel/UCabcdefghij')).toBeNull();
  });
});

describe('parseVideoLink: direct links', () => {
  it.each([
    'https://cdn.example.com/lessons/tajweed-1.mp4',
    'https://cdn.example.com/live/stream.m3u8?token=abc',
    'https://example.org:8443/v.webm#t=10',
  ])('%s plays as a direct video', (u) => {
    expect(parseVideoLink(` ${u} `)).toEqual({ k: 'url', u });
  });

  it.each([
    'http://cdn.example.com/a.mp4',
    'javascript:alert(1)',
    'JaVaScRiPt://x.mp4',
    'data:video/mp4;base64,AAAA',
    'ftp://example.com/a.mp4',
    'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'javascript://youtu.be/dQw4w9WgXcQ',
    'https://user:pass@example.com/a.mp4',
    'https://exa mple.com/a.mp4',
    'https://example.com/"onerror=x.mp4',
    'https://example.com/فيديو.mp4',
    'example.com/a.mp4',
    '',
    `https://example.com/${'a'.repeat(490)}.mp4`,
  ])('refuses %s', (text) => {
    expect(parseVideoLink(text)).toBeNull();
  });

  it('keeps a direct link of exactly 500 characters', () => {
    const u = `https://example.com/${'a'.repeat(476)}.mp4`;
    expect(u).toHaveLength(500);
    expect(parseVideoLink(u)).toEqual({ k: 'url', u });
  });
});

describe('hostOf', () => {
  it('names the site of a direct link', () => {
    expect(hostOf('https://cdn.example.com:8443/a.mp4?x=1')).toBe('cdn.example.com:8443');
    expect(hostOf('not a link')).toBe('not a link');
  });
});

describe('youtubeEmbedUrl', () => {
  it('builds only the privacy-enhanced embed with the player API', () => {
    expect(youtubeEmbedUrl(ID)).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?enablejsapi=1&playsinline=1`,
    );
  });

  it('never builds a URL from something that is not an id', () => {
    expect(() => youtubeEmbedUrl('x"><script>')).toThrow();
  });
});
