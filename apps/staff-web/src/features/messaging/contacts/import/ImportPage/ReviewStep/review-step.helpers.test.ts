import { describe, expect, it, vi } from 'vitest';
import type { ImportChoices } from '@/features/messaging/contacts/import/ImportPage/ImportPage.types';
import { anImport } from '@/features/messaging/contacts/testing/contacts-fixture';
import { reviewView } from './review-step.helpers';

const CHOICES: ImportChoices = {
  mapping: [],
  rule: 'fill',
  country: 'SA',
  tagId: '',
  newTag: '',
  owner: 'none',
};

const viewWith = (onChange: (patch: Partial<ImportChoices>) => void) =>
  reviewView({
    imp: anImport(),
    tags: [],
    people: [],
    me: null,
    choices: CHOICES,
    onChange,
    onBack: () => undefined,
    onRun: () => undefined,
    busy: false,
    error: null,
  });

describe('the review step: one tag, picked or typed', () => {
  it('typing a new tag name clears the picked tag', () => {
    const onChange = vi.fn();
    viewWith(onChange).setNewTag('دفعة الشتاء');
    expect(onChange).toHaveBeenCalledWith({ newTag: 'دفعة الشتاء', tagId: '' });
  });

  it('picking a tag clears the typed name', () => {
    const onChange = vi.fn();
    viewWith(onChange).setTag('tag-1');
    expect(onChange).toHaveBeenCalledWith({ tagId: 'tag-1', newTag: '' });
  });
});
