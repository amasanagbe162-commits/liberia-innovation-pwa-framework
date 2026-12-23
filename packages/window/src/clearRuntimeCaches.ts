/**
 * Deletes every Cache Storage cache on this origin except precaches. Call it on
 * logout or account switch. It does not clear IndexedDB, localStorage or cookies.
 *
 * @param keep Return `true` for any other cache that must survive.
 * @returns The names of the deleted caches.
 */
export const clearRuntimeCaches = async (keep: (cacheName: string) => boolean = () => false): Promise<string[]> => {
  if (typeof caches === "undefined") return [];
  const names = (await caches.keys()).filter((name) => !name.includes("-precache-") && !keep(name));
  await Promise.all(names.map((name) => caches.delete(name)));
  return names;
};
