import { describe, expect, it, vi } from 'vitest';
import { callWith, type ApiClient } from '../../../../core/http';
import { adminTemplateCalls } from '../../admin-templates-api';
import { authoredTemplateCalls } from '../../authored-templates-api';
import { TEMPLATES_KEY, templateQueries } from '../templates-api';
import { input, view } from './templates.test-util';

const clientOf = () => ({
  apiFetch: vi.fn<ApiClient['apiFetch']>(async () => [view]),
  apiSend: vi.fn<ApiClient['apiSend']>(async () => view),
});

describe('template lists', () => {
  it("lists the admin registry or the author's list, both under one key", async () => {
    const client = clientOf();
    const { templateListQuery } = templateQueries(callWith(client));
    expect(templateListQuery('admin').queryKey).toEqual(['messaging', 'templates']);
    expect(templateListQuery('author').queryKey).toEqual(['messaging', 'templates', 'authored']);
    expect(templateListQuery('author').queryKey.slice(0, 2)).toEqual(TEMPLATES_KEY);
    await expect(templateListQuery('author').queryFn()).resolves.toEqual([view]);
    expect(client.apiFetch).toHaveBeenCalledWith('/messaging/templates/authored');
    await expect(templateListQuery('admin').queryFn()).resolves.toEqual([view]);
    expect(client.apiFetch).toHaveBeenLastCalledWith('/messaging/templates');
  });

  it('refuses a list row the template view does not know', async () => {
    const client = clientOf();
    client.apiFetch.mockResolvedValue([{ ...view, status: 'live' }]);
    await expect(authoredTemplateCalls(callWith(client)).list()).rejects.toThrow();
  });
});

describe('template writes', () => {
  it('creates and edits through the author routes', async () => {
    const client = clientOf();
    const authored = authoredTemplateCalls(callWith(client));
    const create = authored.create({ key: null, category: 'utility', ...input });
    await expect(create).resolves.toEqual(view);
    const created = expect.objectContaining({ category: 'utility' });
    expect(client.apiSend).toHaveBeenCalledWith('POST', '/messaging/templates/authored', created);
    await authored.edit({ key: 'offer_x', input });
    const path = '/messaging/templates/authored/offer_x';
    expect(client.apiSend).toHaveBeenCalledWith('PATCH', path, input);
  });

  it("edits any template's words through /content as the admin", async () => {
    const client = clientOf();
    await adminTemplateCalls(callWith(client)).editContent({ key: 'lesson_reminder', input });
    const path = '/messaging/templates/lesson_reminder/content';
    expect(client.apiSend).toHaveBeenCalledWith('PATCH', path, input);
  });
});
