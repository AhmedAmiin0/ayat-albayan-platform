/** Focus and select the shown link, ready to copy by hand once the clipboard refused it. */
export function focusAndSelect(el: HTMLInputElement | null): void {
  el?.focus();
  el?.select();
}
