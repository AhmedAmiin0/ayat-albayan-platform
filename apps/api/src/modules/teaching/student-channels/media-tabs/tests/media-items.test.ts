import { describe, expect, it } from 'vitest';
import { itemsOf } from '@/modules/teaching/student-channels/media-tabs/media-items';
import type {
  ItemContext,
  MediaEntry,
} from '@/modules/teaching/student-channels/media-tabs/media-tabs.types';
import { at, LESSON, messageAt, resourceAt } from './media.builder';

const lesson = { id: LESSON, starts_at: at(0) };
const ctx: ItemContext = {
  tab: 'photos',
  urls: new Map([
    ['c1/m1.jpg', 'https://signed/m1'],
    [`${LESSON}/r1.pdf`, 'https://signed/r1'],
  ]),
  lessonOf: () => lesson,
  masked: false,
};
const message = (row: ReturnType<typeof messageAt>): MediaEntry => ({
  source: 'message',
  at: row.created_at,
  row,
});
const resource = (row: ReturnType<typeof resourceAt>): MediaEntry => ({
  source: 'resource',
  at: row.created_at,
  row,
});

describe('the items of a saved media page', () => {
  it('a chat photo: its name, its signed link, its lesson; never the stored path', () => {
    const [item] = itemsOf([message(messageAt('m1', 5))], ctx);
    expect(item).toEqual({
      ...{ id: 'm1', source: 'message', tab: 'photos', title: 'm1.jpg' },
      ...{ url: 'https://signed/m1', mime: 'image/jpeg', size_bytes: 10, duration_ms: null },
      ...{ created_at: at(5), lesson_id: LESSON },
    });
    expect(JSON.stringify(item)).not.toContain('c1/m1.jpg');
  });

  it('a file that could not be signed has no link', () => {
    const [item] = itemsOf([message(messageAt('m9', 5))], ctx);
    expect(item?.url).toBeNull();
  });

  it('a resource file: its title, its signed link and its own lesson', () => {
    const [item] = itemsOf([resource(resourceAt('r1', 6))], { ...ctx, tab: 'files' });
    expect(item).toMatchObject({ id: 'r1', source: 'resource', title: 'r1.pdf' });
    expect([item?.url, item?.lesson_id]).toEqual(['https://signed/r1', LESSON]);
    expect(JSON.stringify(item)).not.toContain(`${LESSON}/r1.pdf`);
  });

  it('a link resource keeps its address; a text message gives one item per link', () => {
    const link = resourceAt('r2', 7, {
      kind: 'link',
      url: 'https://quran.com',
      storage_path: null,
    });
    const text = messageAt('m2', 8, {
      kind: 'text',
      body: 'https://a.example و https://b.example',
    });
    const items = itemsOf([resource(link), message(text)], { ...ctx, tab: 'links' });
    expect(items.map((i) => [i.id, i.url, i.title])).toEqual([
      ['r2', 'https://quran.com', 'r2.pdf'],
      ['m2:0', 'https://a.example', 'https://a.example'],
      ['m2:1', 'https://b.example', 'https://b.example'],
    ]);
  });

  it('a teacher: a phone in a file name is masked, a link holding one is left out', () => {
    const named = messageAt('m1', 5, { attachment_name: '+201001234567.jpg' });
    const wa = messageAt('m3', 6, {
      kind: 'text',
      body: 'https://wa.me/201001234567 https://x.io https://pay.example/?phone=966501234567',
    });
    const masked = { ...ctx, masked: true };
    const [photo] = itemsOf([message(named)], masked);
    const links = itemsOf([message(wa)], { ...masked, tab: 'links' });
    expect(photo?.title).toBe('•••.jpg');
    expect(links.map((i) => i.url)).toEqual(['https://x.io']);
  });

  it('a teacher keeps a meeting link and every link resource the teacher wrote', () => {
    const zoom = 'https://zoom.us/j/81234567890';
    const own = resourceAt('r3', 7, { kind: 'link', url: 'https://wa.me/201001234567' });
    const chat = messageAt('m4', 8, { kind: 'text', body: `${zoom} https://x.io/u/01001234567` });
    const items = itemsOf([resource(own), message(chat)], { ...ctx, masked: true, tab: 'links' });
    expect(items.map((i) => i.url)).toEqual([own.url, zoom]);
  });

  it('a message sent outside any lesson has none', () => {
    const [item] = itemsOf([message(messageAt('m1', 5))], { ...ctx, lessonOf: () => null });
    expect(item?.lesson_id).toBeNull();
  });
});
