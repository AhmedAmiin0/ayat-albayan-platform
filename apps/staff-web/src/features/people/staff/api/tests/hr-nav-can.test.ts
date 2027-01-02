import { PERMISSIONS } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { hrNavCan } from '@/features/people/staff/api/hr-nav-can';

describe('the menu while the staff file is on or off', () => {
  it('on: every key answers as the viewer holds it', () => {
    const held = hrNavCan((key) => key === 'staff.papers', true);
    expect(PERMISSIONS.filter(held)).toEqual(['staff.papers']);
  });

  it('off: only the two keys of the list are taken away', () => {
    const off = hrNavCan(() => true, false);
    expect(PERMISSIONS.filter((key) => !off(key))).toEqual(['staff.read', 'staff.papers']);
  });
});
