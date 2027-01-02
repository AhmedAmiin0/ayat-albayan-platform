import { useEffect } from 'react';
import { unsentForms } from './unsent-forms.store';

/** While the form is open and holds such words, signing out can ask about them. */
export function useUnsentMark(id: string, unsaved: boolean): void {
  useEffect(() => {
    if (!unsaved) return undefined;
    unsentForms.getState().mark(id);
    return () => unsentForms.getState().clear(id);
  }, [id, unsaved]);
}
