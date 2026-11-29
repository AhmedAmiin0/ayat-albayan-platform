import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { home, portalApi } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { WithHome } from './WithHome';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset('read');
});

describe('WithHome', () => {
  it('renders the page with the login once GET /portal/me answers', async () => {
    mockApi.onRead(byPath(portalApi({ me: home({ kind: 'student' }) })));
    renderAt(<WithHome>{(me) => <p>{`kind ${me.kind}`}</p>}</WithHome>);
    expect(await screen.findByText('kind student')).toBeTruthy();
  });

  it('a skeleton until then, never the page', async () => {
    mockApi.onRead(() => new Promise(() => undefined));
    renderAt(<WithHome>{(me) => <p>{`kind ${me.kind}`}</p>}</WithHome>);
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.queryByText(/^kind/)).toBeNull();
  });
});
