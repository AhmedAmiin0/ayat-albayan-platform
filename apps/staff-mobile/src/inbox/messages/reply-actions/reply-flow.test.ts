import { replyFlow } from './reply-flow';

describe('replyFlow', () => {
  it('gives a teacher no reply sheet, even with the sales permission', () => {
    expect(replyFlow(true, false)).toBeNull();
    expect(replyFlow(true, true)).toBeNull();
  });

  it('gives sales its own sheet and everyone else the admin one', () => {
    expect(replyFlow(false, true)).toBe('sales');
    expect(replyFlow(false, false)).toBe('admin');
  });
});
