import { describe, expect, it } from 'vitest';
import { mockCall } from '..';

describe('mockCall timing', () => {
  it('sees a request as soon as call() is made, as a mock function did', () => {
    const api = mockCall();
    void api.call({ method: 'POST', path: '/a' });
    expect(api.writes()).toEqual([{ method: 'POST', path: '/a' }]);
  });

  it('turns a handler that throws into a rejected call', async () => {
    const api = mockCall();
    api.onRead(() => {
      throw new Error('down');
    });
    await expect(api.call({ path: '/a' })).rejects.toThrow('down');
  });

  it('turns a request it cannot read into a rejected call', async () => {
    await expect(mockCall().call({ nope: 1 })).rejects.toThrow();
  });
});
