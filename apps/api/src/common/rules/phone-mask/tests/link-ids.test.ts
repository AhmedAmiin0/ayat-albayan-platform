import { describe, expect, it } from 'vitest';
import { linkHoldsPhone, maskBody } from '@/common/rules/phone-mask';

describe('the long id of a link that is no phone', () => {
  it.each([
    ...['https://app.example.com/report/da45eec8a4b04dce824527706a9177cf'],
    ...['https://teams.microsoft.com/meet/2345678901234'],
    ...['https://teams.live.com/meet/9312345678901?p=aBcDeF'],
    ...['https://teams.microsoft.com/meet/23456789012345?p=aBc'],
    ...[
      'https://teams.microsoft.com/l/meetup-join/19%3ameeting_Yjk%40thread.v2/0?context=%7b%22Tid%22%3a%2212345678-1234-4123-8123-123456789012%22%7d',
    ],
    ...[
      'https://zoom.us/j/81234567890?pwd=12345678.1',
      'https://zoom.us/j/81234567890?pwd=aB12345678.1&uname=x',
    ],
    ...['https://us02web.zoom.us/meeting/register/tZ0123456789'],
    ...['https://us02web.zoom.us/rec/share/abc12345678', 'https://zoom.us/rec/play/12345678ab?x=1'],
    ...['https://www.tiktok.com/@quran/video/7123456789012345678'],
    ...['https://www.facebook.com/watch/?v=1234567890123456'],
    ...['https://docs.google.com/document/d/1AbCdEf/edit#gid=1234567890'],
    ...['https://www.google.com/maps/@30.0444196,31.2357116,15z'],
    ...[
      'https://maps.google.com/?q=30.0444196,31.2357116',
      'https://maps.apple.com/?ll=30.0444196,-31.2357116',
    ],
    ...['https://archive.org/details/20161216-quran', 'https://soundcloud.com/x/tajweed-20201216'],
  ])('%s stays whole', (url) => {
    expect(maskBody(`شاهد ${url} الآن`)).toBe(`شاهد ${url} الآن`);
  });

  it('a phone beside such an id, or in its place, is a phone', () => {
    for (const url of [
      'https://app.example.com/report/da45eec8a4b04dce824527706a9177cf?tel=201001234567',
      'https://app.example.com/report/a4b04dce824527706a9177cf12345678901',
      'https://teams.microsoft.com/meet/201001234567',
      'https://teams.microsoft.com/meet/00201001234567',
      'https://teams.example/meet/2345678901234',
      'https://teams.microsoft.com/meet/2345678901234?p=01001234567',
      'https://zoom.us/j/81234567890?pwd=01001234567',
      'https://zoom.us/meeting/register/01001234567',
      'https://zoom.us/rec/share/201001234567',
      'https://site.example/rec/share/abc12345678',
      'https://site.example/?v=12345678901234',
      'https://site.example/?v=012345678901234',
      'https://site.example/123456789012345678901',
      'https://docs.google.com/document/d/1AbCdEf/edit#gid=12345678901',
      'https://docs.google.com/document/d/1AbCdEf/edit#tel=1234567890',
      'https://site.example/edit#gid=1234567890',
      'https://site.example/maps/@30.0444196,31.2357116,15z',
      'https://www.google.com/maps/30.0444196',
      'https://site.example/20161316-quran',
      'https://site.example/20161216-12',
    ])
      expect(linkHoldsPhone(url), url).toBe(true);
  });
});
