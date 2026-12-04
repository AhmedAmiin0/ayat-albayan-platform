export const line = { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 } as const;

export const pressedLine = ({ pressed }: { pressed: boolean }) => [
  line,
  pressed ? { opacity: 0.7 } : null,
];
