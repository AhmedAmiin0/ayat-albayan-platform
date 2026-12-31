import { expect, it } from 'vitest';
import { recordedStack } from '.';

it('a page keeps the stack’s options under its own', () => {
  const { Stack, pages } = recordedStack();
  expect(Stack({ screenOptions: { header: false, turn: 'up' }, children: 'pages' })).toBe('pages');
  expect(Stack.Protected({ children: 'guarded' })).toBe('guarded');
  expect(Stack.Screen({ name: 'home' })).toBeNull();
  Stack.Screen({ name: 'room', options: { turn: 'any' } });
  expect(pages).toEqual({
    home: { header: false, turn: 'up' },
    room: { header: false, turn: 'any' },
  });
});

it('a stack without options leaves a page only its own', () => {
  const { Stack, pages } = recordedStack();
  Stack({ children: null });
  Stack.Screen({ name: 'home', options: { turn: 'up' } });
  expect(pages).toEqual({ home: { turn: 'up' } });
});
