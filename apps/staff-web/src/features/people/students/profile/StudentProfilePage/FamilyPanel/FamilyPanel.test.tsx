import { studentProfileFixture } from '@ab/shared/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { FamilyPanel } from './FamilyPanel';

vi.mock('@/features/people/students/duplicates/SiblingMerge', () => ({
  SiblingMerge: () => <p>SiblingMerge</p>,
}));

const f = t.students.family;
const SISTER = { id: 's2', code: 'AB-0002', name: 'مريم', status: 'trial' as const };

describe('FamilyPanel «العائلة» (docs/30 §1)', () => {
  it('a student who is their own contact says so, with no empty state', () => {
    const student = studentProfileFixture({ contact_is_self: true, siblings: [] });
    render(<FamilyPanel student={student} />);
    expect(screen.getByText(f.contactIsSelf)).toBeTruthy();
    expect(screen.queryByText(t.students.tabs.noFamily)).toBeNull();
  });

  it('siblings and the guardian as contact: only the sibling list', () => {
    const student = studentProfileFixture({ contact_is_self: false, siblings: [SISTER] });
    render(<FamilyPanel student={student} />);
    expect(screen.getByText('SiblingMerge')).toBeTruthy();
    expect(screen.queryByText(f.contactIsSelf)).toBeNull();
    expect(screen.queryByText(t.students.tabs.noFamily)).toBeNull();
  });
});
