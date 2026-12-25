import { showsGirls } from '@ab/client-core';
import { useNavigate } from '@tanstack/react-router';
import { t, type ToastProps } from '@ab/web-kit';
import type { RuleSavedToastProps } from './RuleSavedToast.types';

const words = t.genderRule;
/** Long enough to read the act as well; the page's undo stands as long. */
const DURATION_MS = 10_000;

export function useRuleSavedToast({ view, onDismiss }: RuleSavedToastProps): ToastProps {
  const navigate = useNavigate();
  const message = t.settingsValues.savedNamed.replace('{name}', words.name);
  const action = {
    label: words.showGirls,
    // No `status` in the address is every kind of student: all the girls who are counted.
    onClick: () => void navigate({ to: '/admin/students', search: { woman: 'needed' } }),
  };
  const toast = { message, onDismiss, duration: DURATION_MS };
  return showsGirls(view) ? { ...toast, action } : toast;
}
