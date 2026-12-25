import { describe, expect, it } from 'vitest';
import { presenceRoutes } from './presence.routes';

const row = { profile_id: 'p1', role: 'teacher', last_seen_at: null, name: 'Mona' };

describe('presenceRoutes (docs/33)', () => {
  it('keeps the paths the api serves today', () => {
    const { self, staff } = presenceRoutes;
    expect(`${self.method} ${self.path}`).toBe('GET /presence/me');
    expect(`${staff.method} ${staff.path}`).toBe('GET /presence/staff');
  });

  it('answers the switch and the staff list', () => {
    expect(presenceRoutes.self.response.parse({ enabled: true })).toEqual({ enabled: true });
    const staff = { enabled: true, staff: [row] };
    expect(presenceRoutes.staff.response.parse(staff)).toEqual(staff);
  });

  it('reads a staff row with an unknown role without one, and refuses a row with no name', () => {
    const { response } = presenceRoutes.staff;
    const answer = (staff: unknown) => ({ enabled: true, staff: [staff] });
    expect(response.parse(answer({ ...row, role: 'guest' })).staff).toEqual([
      { ...row, role: null },
    ]);
    const bare = { profile_id: 'p1', role: 'teacher', last_seen_at: null };
    expect(response.safeParse(answer(bare)).success).toBe(false);
  });
});
