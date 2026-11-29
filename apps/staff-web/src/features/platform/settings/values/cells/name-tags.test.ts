import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { tagLabels } from './name-tags';

const tags = t.settingsValues.tags;

describe('tagLabels', () => {
  it('a typed-confirm key deletes data; a plain one asks first', () => {
    expect(tagLabels('recording_retention_days', false)).toEqual([tags.deletes]);
    expect(tagLabels('meeting_link_auto', false)).toEqual([tags.confirm]);
  });

  it('the given public flag wins over the registry', () => {
    expect(tagLabels('meeting_link_auto', true)).toEqual([tags.public, tags.confirm]);
  });

  it('a row without a key shows only the public tag it is given', () => {
    expect(tagLabels(undefined)).toEqual([]);
    expect(tagLabels(undefined, true)).toEqual([tags.public]);
  });
});
