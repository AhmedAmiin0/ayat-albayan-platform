import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ReadsList } from './ReadsList';

const c = t.studentChannel;

describe('ReadsList: one section of the message reads dialog', () => {
  it('nobody: the title and «none», no list', () => {
    const { container } = render(<ReadsList title="read" read people={[]} />);
    expect(screen.getByRole('heading', { name: 'read' })).toBeTruthy();
    expect(screen.getByText(c.reads.none)).toBeTruthy();
    expect(container.querySelector('ul')).toBeNull();
  });

  it('people: one row each with the name, the role and the time when there is one', () => {
    render(
      <ReadsList
        title="read"
        read
        people={[
          { name: 'Sara', role: 'teacher', when: '10:05' },
          { name: 'Omar', role: 'guardian', when: '' },
        ]}
      />,
    );
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain('Sara');
    expect(rows[0]?.textContent).toContain(c.roles.teacher);
    expect(rows[0]?.textContent).toContain('10:05');
    expect(rows[1]?.textContent).toContain(c.roles.guardian);
    expect(screen.queryByText(c.reads.none)).toBeNull();
  });

  it('the glyph tone follows read and unread', () => {
    const read = render(<ReadsList title="a" read people={[]} />).container;
    expect(read.querySelector('h3 svg')?.getAttribute('class')).toContain('text-read');
    const unread = render(<ReadsList title="b" read={false} people={[]} />).container;
    expect(unread.querySelector('h3 svg')?.getAttribute('class')).toContain('text-tick');
  });
});
