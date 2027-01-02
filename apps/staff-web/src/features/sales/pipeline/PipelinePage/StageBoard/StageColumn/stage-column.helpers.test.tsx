import { aPipelineCard } from '@ab/shared/testing';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { stageColumnView } from './stage-column.helpers';

const kind = { keyOf: () => 'x', emptyText: '', render: () => null };
const viewOf = (count: number, onDrop = vi.fn()) => {
  const cards = [aPipelineCard().build()];
  const column = { key: 'lost', label: 'خسارة', mark: null, count, cards };
  return stageColumnView({ column, kind, onDrop, onShowAll: vi.fn() });
};

it('offers the whole stage only when it holds more than the column shows', () => {
  expect(viewOf(1).showAll).toBeNull();
  expect(viewOf(12).showAll).toBe(t.crm.pipeline.states.showAllCount.replace('{n}', '12'));
});

it('takes a dropped card and asks to move it to this stage', () => {
  const onDrop = vi.fn();
  const view = viewOf(1, onDrop);
  render(<section aria-label="x" onDragOver={view.onDragOver} onDrop={view.onDrop} />);
  const target = screen.getByRole('region');
  expect(fireEvent.dragOver(target)).toBe(false);
  const event = createEvent.drop(target);
  Object.defineProperty(event, 'dataTransfer', { value: { getData: () => 'lead-1' } });
  expect(fireEvent(target, event)).toBe(false);
  expect(onDrop).toHaveBeenCalledWith('lost', 'lead-1');
});

it('speaks the isolated name of a custom stage, else its label', () => {
  const words = t.crm.pipeline.card.column.replace('{count}', '1');
  expect(viewOf(1).spoken).toBe(words.replace('{stage}', 'خسارة'));
  const column = { key: 's', label: 'عرض', spoken: 'معزول', mark: null, count: 1, cards: [] };
  const view = stageColumnView({ column, kind, onDrop: vi.fn(), onShowAll: vi.fn() });
  expect(view.spoken).toBe(words.replace('{stage}', 'معزول'));
});
