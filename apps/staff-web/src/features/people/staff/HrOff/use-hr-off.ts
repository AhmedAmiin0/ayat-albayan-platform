import { useQuery } from '@tanstack/react-query';
import { publicConfigQuery } from '@ab/web-kit';

/** The settings that say which parts are on: until they answer nobody knows that one is off. */
export const useHrOff = () => useQuery(publicConfigQuery);
