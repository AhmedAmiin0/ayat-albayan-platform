import type { PageOptions, RecordedStack } from './expo-stack.types';

/**
 * expo-router's Stack for a test: it opens nothing and keeps the options each page ends up with,
 * its own over the stack's. The guards are ignored, so one render sees every page.
 */
export function recordedStack(): RecordedStack {
  const pages: Record<string, PageOptions> = {};
  const shared: { options: PageOptions } = { options: {} };
  const Stack: RecordedStack['Stack'] = ({ screenOptions = {}, children }) => {
    shared.options = screenOptions;
    return children;
  };
  Stack.Protected = ({ children }) => children;
  Stack.Screen = ({ name, options }) => {
    pages[name] = { ...shared.options, ...options };
    return null;
  };
  return { Stack, pages };
}
