import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { crmSectionCalls, crmSectionsQuery } from '../crm-sections-api';

const VIEW = {
  sections: [
    { section: 'inbox', on: false, locked: false },
    { section: 'instagram', on: false, locked: true },
  ],
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { client: callWith({ request }), request };
};

describe('crm section calls (docs/77 §5)', () => {
  it('reads every section with its switch and lock', async () => {
    const { client, request } = clientAnswering(VIEW);
    await expect(crmSectionCalls(client).view()).resolves.toEqual(VIEW);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: '/admin/crm/sections', method: 'GET' })],
    ]);
  });

  it('turns one section on or off by its path, with only the switch in the body', async () => {
    const { client, request } = clientAnswering(VIEW);
    await crmSectionCalls(client).save({ section: 'pipeline', on: true });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          path: '/admin/crm/sections/pipeline',
          method: 'PUT',
          body: { on: true },
        }),
      ],
    ]);
  });

  it('one query per endpoint, keyed by the route', async () => {
    const { client } = clientAnswering(VIEW);
    const query = crmSectionsQuery(client);
    expect(query.queryKey).toEqual(crmSectionsQuery(client).queryKey);
    await expect(query.queryFn({})).resolves.toEqual(VIEW);
  });
});
