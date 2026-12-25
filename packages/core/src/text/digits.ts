/** An Arabic keypad types Arabic-Indic or Persian digits into codes, amounts and phones. */
export function asciiDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Arabic-Indic digits for mushaf numbering (ayah end marks, page and juz), where the printed
 * mushaf convention wins over the screens' Western digits.
 */
export function indicDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));
}

/** Whether a text holds a digit of any script. */
export const hasDigit = (text: string): boolean => /\p{Nd}/u.test(text);
