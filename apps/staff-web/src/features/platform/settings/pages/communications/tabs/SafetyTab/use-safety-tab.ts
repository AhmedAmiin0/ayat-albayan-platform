import { useState } from 'react';
import { t } from '@ab/web-kit';
import { SAFETY_DRIVERS, type SafetyDriver } from './safety-drivers';
import type { SafetyTabView } from './SafetyTab.types';

const words = t.communicationsHub.safetyDrivers;
const OPTIONS = SAFETY_DRIVERS.map((value) => ({ value, label: words[value] }));

export function useSafetyTab(): SafetyTabView {
  const [driver, setDriver] = useState<SafetyDriver>('guard');
  return { driver, title: words[driver], options: OPTIONS, onDriver: setDriver };
}
