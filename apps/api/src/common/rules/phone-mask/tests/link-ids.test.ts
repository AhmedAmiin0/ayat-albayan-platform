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
    ...['https://docs.google.com/spreadsheets/d/1AbCdEf/edit?gid=1234567890#gid=1234567890'],
    ...[
      'https://www.google.com/maps/place/Mosque/@30.0444196,31.2357116,15z/data=!3d30.0444196!4d31.2357116',
      'https://www.google.com/maps/place/M/@30.04,31.23,15z/data=!1s0x1458123456789abc:0x79df12345678e84b!8m2!3d30.0444196!4d-31.2357116',
      'https://www.google.com/maps/place/M/data=!4m2!3m1!1s0x0:0x79df12345678e84b?sa=X',
      'https://www.google.com/maps/place/M/data=!1s0x1458123456789abc%3A0x79df12345678e84b!8m2',
      'https://maps.google.com/?ftid=0x1458123456789abc:0x79df12345678e84b&hl=ar',
      'https://www.google.com/maps/dir/30.0444196,31.2357116/30.1444196,31.3357116',
    ],
    ...[
      'https://us05web.zoom.us/w/81234567890?tk=abc.DQ&pwd=xyz',
      'https://us05web.zoom.us/wc/81234567890/join?pwd=a1',
      'https://us05web.zoom.us/wc/81234567890/start',
      'https://zoom.us/my/8123456789',
      'https://us05web.zoom.us/launch/jc/81234567890',
    ],
    ...['https://teams.microsoft.com/meet/231234567890?p=AbCdEfGh'],
    ...[
      'https://US05WEB.ZOOM.US/J/81234567890',
      'https://www.google.com/maps/place/M/data=!1s0x0:0x145812345678!8m2',
    ],
    ...[
      'https://site.example/1234/da45eec8a4b04dce824527706a9177cf/5678',
      'https://site.example/1234/7123456789012345678/5678',
      'https://site.example/1234/20261216/5678',
      'https://docs.google.com/d/1234?gid=1234567890#5678',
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
      'https://teams.microsoft.com/meet/201001234567?p=01001234567',
      'https://teams.microsoft.com/meet/201001234567?x=AbCdEfGh',
      'https://site.example/meet/231234567890?p=AbCdEfGh',
      'https://teams.example/meet/2345678901234',
      'https://teams.microsoft.com/meet/2345678901234?p=01001234567',
      'https://zoom.us/j/81234567890?pwd=01001234567',
      'https://zoom.us/meeting/register/01001234567',
      'https://zoom.us/my/01001234567',
      'https://zoom.us/my/201001234567',
      'https://zoom.us/w/201001234567',
      'https://zoom.us/wc/81234567890',
      'https://zoom.us/wc/81234567890/201001234567',
      'https://site.example/w/81234567890',
      'https://zoom.us/rec/share/201001234567',
      'https://site.example/rec/share/abc12345678',
      'https://site.example/?v=12345678901234',
      'https://site.example/?v=012345678901234',
      'https://site.example/123456789012345678901',
      'https://docs.google.com/document/d/1AbCdEf/edit#gid=12345678901',
      'https://docs.google.com/document/d/1AbCdEf/edit#tel=1234567890',
      'https://site.example/edit#gid=1234567890',
      'https://docs.google.com/document/d/1AbCdEf/edit?gid=1234567890#tel=1234567890',
      'https://site.example/maps/data=!3d30.0444196!4d31.2357116',
      'https://www.google.com/maps/place/M/data=!3d201001234567',
      'https://www.google.com/maps/place/M/data=!1s0x201001234567',
      'https://www.google.com/maps/place/M/data=!1s0x0:201001234567',
      'https://www.google.com/maps/place/M/data=!1s0x0:0x201001234567abcde',
      'https://maps.google.com/?ftid=201001234567',
      'https://site.example/?ftid=0x1458123456789abc:0x79df12345678e84b',
      'https://site.example/maps/@30.0444196,31.2357116,15z',
      'https://www.google.com/maps/30.0444196',
      'https://site.example/20161316-quran',
      'https://site.example/20161216-12',
    ])
      expect(linkHoldsPhone(url), url).toBe(true);
  });
});
