import { routePath } from '@ab/core';
import { describe, expect, it } from 'vitest';
import { payPageRoutes } from '../payment-link.routes';

const link = {
  status: 'open',
  first_name: 'S',
  amount: 120,
  currency: 'SAR',
  package: '4',
  lessons: 4,
  sandbox: true,
};

describe('payPageRoutes.page (docs/30): the public pay link, read as JSON by the pay page', () => {
  it('is GET /pay/:token, public, tagged stripe, with no permission', () => {
    const { method, path, isPublic, tags } = payPageRoutes.page;
    expect({ method, path, isPublic, tags }).toEqual({
      method: 'GET',
      path: '/pay/:token',
      isPublic: true,
      tags: ['stripe'],
    });
    expect('permissions' in payPageRoutes.page).toBe(false);
  });

  it('fills the token encoded, as the pay page sends it', () => {
    expect(routePath(payPageRoutes.page, { token: 'a/b c' })).toBe('/pay/a%2Fb%20c');
  });

  it('answers the link as JSON or the HTML page as text, and refuses anything else', () => {
    const { response } = payPageRoutes.page;
    expect(response.safeParse(link).success).toBe(true);
    expect(response.safeParse('<html></html>').success).toBe(true);
    expect(response.safeParse(42).success).toBe(false);
  });
});
