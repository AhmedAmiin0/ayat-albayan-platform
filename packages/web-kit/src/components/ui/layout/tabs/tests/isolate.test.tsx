import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tabs } from '@ab/web-kit/components/ui/layout/tabs/Tabs';

const noop = () => undefined;

describe('Tabs keep a label apart from its count', () => {
  it('isolates the label, so an Arabic name in an English page never swallows its count', () => {
    const tabs = [{ value: 'a', label: 'تواصل أول', count: 2 }];
    render(
      <div dir="ltr">
        <Tabs label="Stages" tabs={tabs} value="a" onChange={noop} />
      </div>,
    );
    const tab = screen.getByRole('tab');
    const label = tab.querySelector('bdi');
    expect(label?.textContent).toBe('تواصل أول');
    expect(label?.nextElementSibling?.textContent).toBe('2');
  });
});
