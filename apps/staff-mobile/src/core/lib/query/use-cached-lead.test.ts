import { QueryClient } from '@tanstack/react-query';
import { listKey } from '@ab/mobile-kit';
import { cachedList, huda, unnamed } from '@/inbox/shared/fixtures';
import { findCachedLead } from './use-cached-lead';

test('no cached list: no lead', () => {
  expect(findCachedLead(new QueryClient(), huda.id)).toBeUndefined();
});

test('finds the lead in any cached inbox list', () => {
  const client = new QueryClient();
  client.setQueryData(listKey('/leads', { q: '' }), cachedList([unnamed]));
  client.setQueryData(listKey('/leads', { q: 'x' }), cachedList([huda]));
  expect(findCachedLead(client, huda.id)).toEqual(huda);
  expect(findCachedLead(client, 'missing')).toBeUndefined();
});

test('the freshest list wins when two hold the same lead', () => {
  const client = new QueryClient();
  const renamed = { ...huda, name: 'renamed' };
  client.setQueryData(listKey('/leads', { q: 'old' }), cachedList([huda]), { updatedAt: 1 });
  client.setQueryData(listKey('/leads', { q: 'new' }), cachedList([renamed]), { updatedAt: 2 });
  expect(findCachedLead(client, huda.id)?.name).toBe('renamed');
});
