import {
  linkOwnersOf,
  linkRulesOf,
  SHORT_LINKS_KEY,
  shortLinkQueries,
  shortLinkSends,
  type LinkOwner,
  type ShortLinkListFilter,
} from '@ab/client-core';
import type { ShortLinkDetail, ShortLinkRow } from '@ab/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';

// Short links (docs/19).

const client = call;
const queries = shortLinkQueries(client);
const sends = shortLinkSends(client);

/** The rows hold phones and names: kept off the disk cache. */
const meta = { noPersist: true };

/** The list rows the screen shows at once (the API's maximum page). */
const LIST_SIZE = 100;

export const useShortLinks = (filter: ShortLinkListFilter) =>
  useQuery({
    ...queries.listQuery({ ...filter, pageSize: LIST_SIZE }),
    placeholderData: keepPreviousData,
    meta,
  });

const useRules = () => useQuery({ ...queries.rulesQuery, meta }).data;

/** The days a link runs and stays, as the server counts them. */
export const useLinkDays = () => linkRulesOf(useRules());

/** The owner pills' people without the viewer; no `me` (no short_links.all) means no pills. */
export function useOtherOwners(
  rows: readonly ShortLinkRow[],
  me: string | null,
): LinkOwner[] | null {
  const owners = linkOwnersOf(useRules(), rows);
  return me === null ? null : owners.filter((o) => o.id !== me);
}

export const useShortLink = (code: string) => useQuery({ ...queries.detailQuery(code), meta });

/** GET /short-links/people: idle under PEOPLE_SEARCH_MIN characters. */
export const useLinkPeople = (search: string) =>
  useQuery({ ...queries.peopleQuery(search), placeholderData: keepPreviousData, meta });

/** A write's answer becomes the link's detail at once; every list reads again. */
function useSettle() {
  const qc = useQueryClient();
  return (link: ShortLinkDetail) => {
    qc.setQueryData(queries.detailQuery(link.code).queryKey, link);
    return qc.invalidateQueries({ queryKey: SHORT_LINKS_KEY });
  };
}

export const useCreateLink = () =>
  useMutation({ mutationFn: sends.create, onSuccess: useSettle() });

export const useUpdateLink = () =>
  useMutation({ mutationFn: sends.update, onSuccess: useSettle() });

export const useRevokeLink = () =>
  useMutation({ mutationFn: sends.revoke, onSuccess: useSettle() });

export const useResendLink = () =>
  useMutation({ mutationFn: sends.resend, onSuccess: useSettle() });
