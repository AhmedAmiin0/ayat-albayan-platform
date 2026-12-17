import { metaAppsCalls, numbersCalls } from '@ab/client-core';
import { metaAppsRoutes, type MetaAppSecretName, type MetaAppUpdate } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';
import { NUMBERS_PATH } from '@/ops/numbers/use-numbers';

const META_APPS_PATH = metaAppsRoutes.list.path;
const apps = metaAppsCalls(call);
const numbers = numbersCalls(call);

interface SecretWrite {
  name: MetaAppSecretName;
  /** null removes the saved value. */
  value: string | null;
}

export function useMetaApps() {
  return useQuery({ queryKey: pathKey(META_APPS_PATH), queryFn: apps.list });
}

/** An app or a link changes the apps' linked counts and the numbers' settings alike. */
function useRefresh() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: pathKey(META_APPS_PATH) }),
      qc.invalidateQueries({ queryKey: pathKey(NUMBERS_PATH) }),
    ]);
}

export function useCreateMetaApp() {
  return useMutation({ mutationFn: apps.create, onSuccess: useRefresh() });
}

export function useUpdateMetaApp(id: string) {
  return useMutation({
    mutationFn: (body: MetaAppUpdate) => apps.update({ id, body }),
    onSuccess: useRefresh(),
  });
}

export function useRemoveMetaApp(id: string) {
  return useMutation({ mutationFn: () => apps.remove(id), onSuccess: useRefresh() });
}

/** Writes or removes one write-only secret. */
export function useWriteMetaAppSecret(id: string) {
  return useMutation({
    mutationFn: ({ name, value }: SecretWrite) =>
      value === null ? apps.clearSecret({ id, name }) : apps.putSecret({ id, name, value }),
    onSuccess: useRefresh(),
  });
}

/** PATCHes only the number's link (docs/71 part 1); null unlinks it. */
export function useLinkNumberApp(numberId: string) {
  return useMutation({
    mutationFn: (metaAppId: string | null) =>
      numbers.update({ id: numberId, body: { meta_app_id: metaAppId } }),
    onSuccess: useRefresh(),
  });
}
