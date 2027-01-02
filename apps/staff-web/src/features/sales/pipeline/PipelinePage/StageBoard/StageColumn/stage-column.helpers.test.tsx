import { aPipelineCard } from '@ab/shared/testing';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { stageColumnView } from './stage-column.helpers';
import type { StageColumnProps } from './StageColumn.types';

const ctx: StageColumnProps['ctx'] = {
  ...{ base: 'admin', now: new Date(0), ownersShown: true, canMove: true },
  ...{ pendingId: null, onMove: vi.fn() },
};
const viewOf = (count: number, onDrop = vi.fn()) => {
  const column = { stage: 'lost' as const, count, cards: [aPipelineCard().build()] };
  return stageColumnView({ column, ctx, onDrop, onShowAll: vi.fn() });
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
