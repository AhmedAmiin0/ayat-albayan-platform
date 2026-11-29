import { describe, expect, it } from 'vitest';
import { parsedCall } from '../../../../core/http/testing/answering-call';
import { adminTemplateCalls } from '../../admin-templates-api';
import { authoredTemplateCalls } from '../../authored-templates-api';
import { TEMPLATES_KEY, templateQueries } from '../templates-api';
import { input, view } from './templates.test-util';

const clientOf = () => {
  const api = parsedCall();
  api.onRead(() => [view]);
  api.onWrite(() => view);
  return api;
};

describe('template lists', () => {
  it("lists the admin registry or the author's list, both under one key", async () => {
    const client = clientOf();
    const { templateListQuery } = templateQueries(client.call);
    expect(templateListQuery('admin').queryKey).toEqual(['messaging', 'templates']);
    expect(templateListQuery('author').queryKey).toEqual(['messaging', 'templates', 'authored']);
    expect(templateListQuery('author').queryKey.slice(0, 2)).toEqual(TEMPLATES_KEY);
    await expect(templateListQuery('author').queryFn()).resolves.toEqual([view]);
    expect(client.reads()).toContainEqual({ method: 'GET', path: '/messaging/templates/authored' });
    await expect(templateListQuery('admin').queryFn()).resolves.toEqual([view]);
    expect(client.reads().at(-1)).toEqual({ method: 'GET', path: '/messaging/templates' });
  });

  it('refuses a list row the template view does not know', async () => {
    const client = clientOf();
    client.onRead(() => [{ ...view, status: 'live' }]);
    await expect(authoredTemplateCalls(client.call).list()).rejects.toThrow();
  });
});

describe('template writes', () => {
  it('creates and edits through the author routes', async () => {
    const client = clientOf();
    const authored = authoredTemplateCalls(client.call);
    const create = authored.create({ key: null, category: 'utility', ...input });
    await expect(create).resolves.toEqual(view);
    const created = expect.objectContaining({ category: 'utility' });
    const path = '/messaging/templates/authored';
    expect(client.writes()).toContainEqual({ method: 'POST', path, body: created });
    await authored.edit({ key: 'offer_x', input });
    const edit = { method: 'PATCH', path: `${path}/offer_x`, body: input };
    expect(client.writes()).toContainEqual(edit);
  });

  it("edits any template's words through /content as the admin", async () => {
    const client = clientOf();
    await adminTemplateCalls(client.call).editContent({ key: 'lesson_reminder', input });
    const path = '/messaging/templates/lesson_reminder/content';
    expect(client.writes()).toContainEqual({ method: 'PATCH', path, body: input });
  });
});
