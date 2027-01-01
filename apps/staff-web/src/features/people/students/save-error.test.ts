import { ApiError, t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { createdMergeErrorText, mergeErrorText, saveErrorText } from './save-error';

const refused = new ApiError(409, { code: 'gender_rule' });
const inFile = new ApiError(409, { code: 'gender_rule', man_in: 'file' });

describe('saveErrorText', () => {
  it('a man for a girl: choose a woman', () => {
    expect(saveErrorText(refused)).toBe(t.genderRule.refused);
    expect(saveErrorText(refused, { gender: undefined })).toBe(t.genderRule.refused);
  });

  it('a boy’s file set to girl while a man teaches: the teacher first, then the gender', () => {
    expect(saveErrorText(refused, { gender: 'female' })).toBe(t.genderRule.genderRefused);
  });

  it('her planned lessons are with a man: move them under «change teacher» first', () => {
    const withLessons = new ApiError(409, { code: 'gender_rule', man_in: 'lessons' });
    expect(saveErrorText(withLessons, { gender: 'female' })).toBe(
      t.genderRule.genderRefusedLessons,
    );
    expect(saveErrorText(inFile, { gender: 'female' })).toBe(t.genderRule.genderRefused);
    expect(saveErrorText(withLessons)).toBe(t.genderRule.refused);
  });

  it('anything else is the general error', () => {
    expect(saveErrorText(new ApiError(500), { gender: 'female' })).toBe(t.common.error);
  });
});

describe('mergeErrorText', () => {
  it('lessons of a man would move to a girl: move them to a woman first', () => {
    expect(mergeErrorText(refused)).toBe(t.genderRule.mergeRefused);
  });

  it('a man stands in her file: choose a woman there first', () => {
    expect(mergeErrorText(inFile)).toBe(t.genderRule.mergeRefusedFile);
  });

  it('anything else is the general error', () => {
    expect(mergeErrorText(new ApiError(500))).toBe(t.common.error);
  });
});

describe('createdMergeErrorText', () => {
  it('the new file was added and stays: it is named, and the lessons to move come first', () => {
    const text = createdMergeErrorText(refused, ' ريم ');
    expect(text).toBe(t.genderRule.createdNotMerged.replace('{name}', 'ريم'));
  });

  it('the same when a man stands in the file that is kept', () => {
    const text = createdMergeErrorText(inFile, ' ريم ');
    expect(text).toBe(t.genderRule.createdNotMergedFile.replace('{name}', 'ريم'));
  });

  it('anything else is the general error', () => {
    expect(createdMergeErrorText(new ApiError(500), 'ريم')).toBe(t.common.error);
  });
});
