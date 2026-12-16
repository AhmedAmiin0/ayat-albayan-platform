import { describe, expect, it } from 'vitest';
import { channelMediaRoutes } from '../channel-media-tabs.routes';

describe('the saved media routes', () => {
  it('the teacher reads by student id, the family on its portal chat path', () => {
    const { teacher, portal } = channelMediaRoutes;
    expect([teacher.method, teacher.path, teacher.permissions]).toEqual([
      'GET',
      '/teachers/me/channels/:studentId/media',
      ['self.teacher'],
    ]);
    expect([portal.method, portal.path, portal.permissions]).toEqual([
      'GET',
      '/portal/students/:id/channel/media',
      ['self.portal'],
    ]);
  });

  it('a malformed student id never reaches the handler', () => {
    expect(channelMediaRoutes.teacher.params.safeParse({ studentId: 'x' }).success).toBe(false);
  });
});
