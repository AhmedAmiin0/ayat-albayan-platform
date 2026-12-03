import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { shape, type, useTheme } from '@ab/mobile-kit';
import { usersApi } from '@/users/shared/api';
import type { LinkPickerProps } from './LinkPicker.types';

export function useLinkPicker({ kind, value, locked = false }: LinkPickerProps) {
  const { color } = useTheme();
  const [q, setQ] = useState('');
  const found = useQuery({ ...usersApi.candidatesQuery(kind, q), enabled: !value });
  const items = found.data ?? [];
  const box = {
    minHeight: 44,
    borderWidth: 1,
    borderColor: color.rule,
    borderRadius: shape.radius.md,
    paddingHorizontal: 12,
  };
  return {
    locked,
    setQ,
    items,
    searching: found.isPending,
    empty: found.data !== undefined && items.length === 0,
    box,
    text: { fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink },
    itemStyle: ({ pressed }: { pressed: boolean }) => [
      box,
      { justifyContent: 'center' as const, backgroundColor: pressed ? color.sunk : color.raised },
    ],
  };
}
