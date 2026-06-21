import { createRoot, runWithOwner } from "solid-js";

/**
 * A reactive scope that lives for the whole page, detached from any component.
 *
 * Solid 2.0 disposes `createRoot` with its parent owner by default, so module
 * singletons must opt into "forever" lifetime explicitly. `runWithOwner(null)`
 * detaches from any caller; the inner `createRoot` still provides the owner
 * that effects/memos require (a bare null owner would trip NO_OWNER_EFFECT).
 */
export function detachedRoot<T>(fn: () => T): T {
  return runWithOwner(null as never, () => createRoot(() => fn()));
}
