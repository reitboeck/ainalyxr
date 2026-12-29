import type { Fixes } from "./api.js";

type Result = NonNullable<Fixes["result"]>;

/** Keep the W numbers assigned at dispatch, including skipped items and later marks. */
export function fixGroups(result: Result) {
  return [
    { earlier: false, items: result.items.filter((item) => !item.marked) },
    { earlier: true, items: result.items.filter((item) => item.marked) },
  ].filter((group) => group.items.length > 0);
}

/** W1 alone only identifies a slot in one answer. */
export function stillCopyable(item: Result["items"][number], at: string, fresh: Fixes["result"] | undefined) {
  const current = fresh?.items.find((x) => x.id === item.id);
  return !!current?.canCopy && fresh?.run.at === at && JSON.stringify(current) === JSON.stringify(item);
}
