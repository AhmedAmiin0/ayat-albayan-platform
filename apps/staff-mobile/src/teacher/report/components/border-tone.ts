/** A field's edge colour: the first tone whose flag is on, else the plain input rule. */
export function borderTone(
  flags: readonly (readonly [boolean | undefined, 'bad' | 'lapis'])[],
): 'bad' | 'lapis' | 'ruleInput' {
  return flags.find(([on]) => on === true)?.[1] ?? 'ruleInput';
}
