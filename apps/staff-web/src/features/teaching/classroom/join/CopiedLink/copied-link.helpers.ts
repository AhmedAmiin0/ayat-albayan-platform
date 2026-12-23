/** A fresh guest link and whether the clipboard took it. */
export interface StudentLink {
  url: string;
  copied: boolean;
}

/** Focus and select the shown link, ready to copy by hand once the clipboard refused it. */
export function focusAndSelect(el: HTMLInputElement | null): void {
  el?.focus();
  el?.select();
}
