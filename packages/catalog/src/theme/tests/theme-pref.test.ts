import { describe, expect, it } from 'vitest';
import { themePrefSchema } from '../theme.schemas';

describe('themePrefSchema', () => {
  it('names the three choices a user may save: follow the device, light or dark', () => {
    expect(themePrefSchema.options).toEqual(['auto', 'light', 'dark']);
  });

  it('refuses any other choice', () => {
    expect(themePrefSchema.safeParse('sepia').success).toBe(false);
  });
});
