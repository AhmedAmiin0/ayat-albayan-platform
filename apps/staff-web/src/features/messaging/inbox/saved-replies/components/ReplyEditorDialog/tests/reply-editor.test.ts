import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { draftOf } from '@/features/messaging/inbox/saved-replies/lib/reply-draft';
import {
  editorTitle,
  isBlankDraft,
  requiredError,
} from '@/features/messaging/inbox/saved-replies/components/ReplyEditorDialog/reply-editor';

const draft = { ...draftOf(null), title: 'Welcome', body: 'Hello' };

describe('isBlankDraft', () => {
  it('needs both a title and a body that are not only spaces', () => {
    expect(isBlankDraft(draft)).toBe(false);
    expect(isBlankDraft({ ...draft, title: '  ' })).toBe(true);
    expect(isBlankDraft({ ...draft, body: '' })).toBe(true);
  });
});

describe('requiredError', () => {
  it('shows only after a tried save and only on a blank field', () => {
    expect(requiredError(false, '')).toBeUndefined();
    expect(requiredError(true, 'x')).toBeUndefined();
    expect(requiredError(true, ' ')).toBe(t.common.required);
  });
});

describe('editorTitle', () => {
  it('titles an edit apart from a new reply', () => {
    expect(editorTitle(true)).toBe(t.savedReplies.editTitle);
    expect(editorTitle(false)).toBe(t.savedReplies.addTitle);
  });
});
