import { describe, expect, it } from 'vitest';
import type { ExpenseCategoryView } from '@/features/finance/expenses/api';
import { shownCategories } from '@/features/finance/expenses/ExpenseFields/CategorySelect/CategorySelect.helpers';

const category = (key: string, active: boolean): ExpenseCategoryView => ({
  key,
  label_ar: key,
  label_en: null,
  active,
});
const LIST = [category('rent', true), category('old', false), category('ads', true)];

describe('shownCategories', () => {
  it('keeps only active categories for a new expense', () => {
    expect(shownCategories(LIST, 'rent').map((c) => c.key)).toEqual(['rent', 'ads']);
  });

  it('keeps the retired category the expense already has', () => {
    expect(shownCategories(LIST, 'old').map((c) => c.key)).toEqual(['rent', 'old', 'ads']);
  });

  it('shows nothing when there is no category', () => {
    expect(shownCategories([], '')).toEqual([]);
  });
});
