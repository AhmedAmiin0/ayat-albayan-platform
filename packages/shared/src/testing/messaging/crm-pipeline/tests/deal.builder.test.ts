import { describe, expect, it } from 'vitest';
import { dealBoardSchema, dealCardSchema, pipelinesViewSchema } from '../../../../messaging';
import { aDealBoard, aDealCard, aPipelinesView } from '../index';

describe('the deal builders', () => {
  it('build a deal card the contract reads', () => {
    const card = aDealCard().titled('صفقة').named(null).withPhone(null).build();
    expect(dealCardSchema.parse(card)).toEqual(card);
    expect(card).toMatchObject({ title: 'صفقة', name: null, phone: null });
  });

  it('build a board with its stages and a pipelines view', () => {
    const card = aDealCard().build();
    const board = aDealBoard().withCards([card]).build();
    expect(dealBoardSchema.parse(board).stages[0]?.cards).toEqual([card]);
    expect(board.stages[0]?.count).toBe(1);
    expect(pipelinesViewSchema.parse(aPipelinesView().custom().build()).source).toBe('custom');
  });
});
