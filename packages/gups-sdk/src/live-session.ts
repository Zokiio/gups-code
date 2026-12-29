import { LIVE_SESSION_FEATURE, LIVE_SESSION_MINOR } from "./generated/version";
import type { Change, Snapshot } from "./generated/protocol";

/** Explicit opt-in. SDK defaults stay unchanged. */
export const liveSessionFeature = LIVE_SESSION_FEATURE;
export const liveSessionMinor = LIVE_SESSION_MINOR;
export type LiveSession = NonNullable<Snapshot["live_session"]>;

/** Reset replaces the entire association; absence means no known live session. */
export const liveSessionFromSnapshot = (snapshot: Snapshot): LiveSession | null =>
  snapshot.live_session ?? null;

/** Apply only changes from the same thread watch. A null value clears the association. */
export function applyLiveSessionChange(current: LiveSession | null, change: Change): LiveSession | null {
  return change.type === "live_session" ? change.value ?? null : current;
}
