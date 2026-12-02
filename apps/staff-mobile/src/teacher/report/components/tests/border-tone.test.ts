import { borderTone } from '@/teacher/report/components/border-tone';

describe('borderTone', () => {
  it('takes the first flag that is on', () => {
    expect(
      borderTone([
        [true, 'bad'],
        [true, 'lapis'],
      ]),
    ).toBe('bad');
    expect(
      borderTone([
        [false, 'bad'],
        [true, 'lapis'],
      ]),
    ).toBe('lapis');
    expect(
      borderTone([
        [true, 'lapis'],
        [true, 'bad'],
      ]),
    ).toBe('lapis');
  });

  it('falls back to the input rule when no flag is on or set', () => {
    expect(
      borderTone([
        [undefined, 'bad'],
        [false, 'lapis'],
      ]),
    ).toBe('ruleInput');
    expect(borderTone([])).toBe('ruleInput');
  });
});
