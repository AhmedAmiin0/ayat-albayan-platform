import { vi } from 'vitest';

/**
 * Presses a button, and again the moment that it is on again, until told to stop. React draws by
 * itself meanwhile, as in a browser: `act` would close the gap between an answer and its effects.
 */
export function pressedWheneverOn(button: HTMLButtonElement): () => void {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
  const again = new MutationObserver(() => {
    if (!button.disabled) button.click();
  });
  again.observe(button, { attributes: true });
  button.click();
  return () => {
    again.disconnect();
    vi.unstubAllGlobals();
  };
}
