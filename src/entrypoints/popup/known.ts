import { useEffect, useMemo, useState } from 'react';
import { browser } from '#imports';
import {
  type Item,
  type PermissionRow,
  settings,
  switchedPermissions,
} from './sections';

type Permission = PermissionRow['permission'];
type Key = Item<unknown> | Permission;

// What the popup's sections show: each setting's value, and whether each
// permission a switch asks for is granted.
export type Known = {
  // one of `settings` (see sections.ts); any other reads as undefined
  setting: <T>(item: Item<T>) => T;
  granted: (permission: Permission) => boolean;
};

const isGranted = (permission: Permission) =>
  browser.permissions.contains({ permissions: [permission] });

// Everything the sections show, read together as the popup opens and kept
// current after; undefined until it's all read. Each section is mounted fresh
// when it's picked, and one reading its own values then would show its
// switches blank for a frame or more on every pick while storage answered.
export function useKnown(): Known | undefined {
  const [values, setValues] = useState<ReadonlyMap<Key, unknown>>();

  useEffect(() => {
    // read again on every change heard, keeping only the latest read: an
    // earlier one could answer after it, with what came before the change
    let latest = 0;
    const read = () => {
      const id = ++latest;
      void Promise.all([
        ...settings.map(async (item): Promise<[Key, unknown]> => [
          item,
          await item.getValue(),
        ]),
        ...switchedPermissions.map(
          async (permission): Promise<[Key, unknown]> => [
            permission,
            await isGranted(permission),
          ],
        ),
      ]).then((values) => {
        if (id === latest) setValues(new Map(values));
      });
    };

    read();
    const unwatch = settings.map((item) => item.watch(read));
    browser.permissions.onAdded.addListener(read);
    browser.permissions.onRemoved.addListener(read);
    return () => {
      // nothing pending is put back after cleanup (StrictMode runs this twice)
      latest++;
      for (const stop of unwatch) stop();
      browser.permissions.onAdded.removeListener(read);
      browser.permissions.onRemoved.removeListener(read);
    };
  }, []);

  return useMemo(
    () =>
      values && {
        setting: <T>(item: Item<T>) => values.get(item) as T,
        granted: (permission) => values.get(permission) === true,
      },
    [values],
  );
}
