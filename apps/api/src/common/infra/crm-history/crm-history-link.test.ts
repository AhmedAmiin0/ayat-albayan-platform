import { describe, expect, it } from 'vitest';
import { CRM_MEDIA_PREFIX, crmMediaUrl, looksCrmHistory, shownBody } from './crm-history-link';

// An imported CRM file's body is only its storage link. Only that exact shape is ever read as one
// (allowedCrmUrl also checks the host before any fetch: the SSRF guard).

const HOST = 'files.crm.example';
const link = (name = 'inbound/1-image-1.webp', host = HOST) =>
  `https://${host}${CRM_MEDIA_PREFIX}account-test/${name}`;

describe('crmMediaUrl (the shape of an old-CRM file link)', () => {
  it('takes one https link under the chat-media prefix, trimmed', () => {
    expect(crmMediaUrl(`  ${link()}\n`)?.href).toBe(link());
  });

  it.each([
    ['http', link().replace('https://', 'http://')],
    ['extra text', `صورة ${link()}`],
    ['two links', `${link()} ${link()}`],
    ['a query', `${link()}?x=1`],
    ['a fragment', `${link()}#a`],
    ['a port', link().replace(HOST, `${HOST}:8443`)],
    ['userinfo', link().replace('https://', 'https://u:p@')],
    ['another bucket', `https://${HOST}/storage/v1/object/public/other/x.webp`],
    ['a signed path', `https://${HOST}/storage/v1/object/sign/chat-media/x.webp`],
    ['dot segments', `https://${HOST}/storage/v1/object/public/chat-media/../secret/x`],
    ['an encoded dot', `https://${HOST}/storage/v1/object/public/chat-media/%2e%2e/x`],
    ['an encoded slash', `https://${HOST}/storage/v1/object/public/chat-media/a%2Fb`],
    ['a backslash', `https://${HOST}/storage/v1/object/public/chat-media/a\\b`],
    ['the bare prefix', `https://${HOST}/storage/v1/object/public/chat-media/`],
    ['not canonical (upper-case host)', link().replace(HOST, HOST.toUpperCase())],
    ['empty', ''],
  ])('refuses %s', (_name, body) => {
    expect(crmMediaUrl(body)).toBeNull();
  });

  it('refuses null', () => {
    expect(crmMediaUrl(null)).toBeNull();
  });
});

describe('looksCrmHistory and shownBody', () => {
  it('a v_threads last message: inbound, a mime and only the link', () => {
    const voice = { direction: 'inbound', media_mime: 'audio/ogg; codecs=opus', body: link('v.ogg') };
    expect(looksCrmHistory(voice)).toBe(true);
    expect(looksCrmHistory({ direction: 'inbound', media_mime: null, body: link() })).toBe(false);
    expect(looksCrmHistory({ ...voice, direction: 'outbound' })).toBe(false);
  });

  it('a text stays; an old-CRM file shows no text; a file with no caption has none', () => {
    expect(shownBody({ direction: 'inbound', media_mime: null, body: 'شكرًا' })).toBe('شكرًا');
    expect(shownBody({ direction: 'inbound', media_mime: 'image/jpeg', body: link() })).toBeNull();
    expect(shownBody({ direction: 'outbound', media_mime: 'image/jpeg', body: null })).toBeNull();
  });
});
