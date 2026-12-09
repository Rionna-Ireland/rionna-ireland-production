/**
 * "My horses" dashboard section logic (S8-03 §4).
 *
 * Pure, framework-free helpers the section + card lean on: optimistic follow
 * cache updates, the "hide when nothing to follow" rule, per-row pending
 * checks, and the horse-card formatting (photo, pedigree, result rows) that
 * mirrors mobile Stables (`result-row.tsx`, `next-entry-card.tsx`).
 */

export interface FollowableHorse {
	id: string;
	name: string;
	isFollowing: boolean;
}

/**
 * Optimistically flips one horse's follow state in a cached list, leaving the
 * rest untouched. Generic over `T` so it can be applied directly to the real
 * (wider) query cache shape — not just the `FollowableHorse` view — without
 * losing any fields the cache carries.
 */
export function applyFollowToggle<T extends { id: string; isFollowing: boolean }>(
	horses: T[] | undefined,
	horseId: string,
	isFollowing: boolean,
): T[] | undefined {
	return horses?.map((horse) => (horse.id === horseId ? { ...horse, isFollowing } : horse));
}

/** How many of the org's published horses the member currently follows. */
export function countFollowing(horses: FollowableHorse[] | undefined): number {
	return (horses ?? []).filter((horse) => horse.isFollowing).length;
}

/** No published horses at all → nothing to follow, hide the section entirely. */
export function shouldHideSection(isLoading: boolean, horses: FollowableHorse[] | undefined): boolean {
	return !isLoading && (!horses || horses.length === 0);
}

/**
 * S8-04 §5: `followHorseProcedure`/`unfollowHorseProcedure` resolve
 * successfully (no thrown `ORPCError`) with `{ ok: false, disabled: true }`
 * when the org-level `features.horseFollows` kill-switch is off — the
 * mutation's `onError` never fires for this case, so callers must check the
 * resolved data themselves to know the optimistic flip needs rolling back.
 */
export function isDisabledFollowResult(data: unknown): boolean {
	return (
		!!data &&
		typeof data === "object" &&
		"ok" in data &&
		(data as { ok: unknown }).ok === false
	);
}

/** Whether a follow/unfollow mutation is in flight for this specific horse row. */
export function isPendingForHorse(
	mutation: { isPending: boolean; variables?: { horseId: string } | undefined },
	horseId: string,
): boolean {
	return mutation.isPending && mutation.variables?.horseId === horseId;
}

export interface HorsePhoto {
	url: string;
	caption?: string;
}

/** First photo's URL, or null if the horse has no photos (or the field is malformed). */
export function firstPhotoUrl(photos: unknown): string | null {
	if (!Array.isArray(photos) || photos.length === 0) {
		return null;
	}
	const first = photos[0] as HorsePhoto | undefined;
	return first?.url ?? null;
}

export interface NextRunEntry {
	horseId: string;
}

/** Whether the org-wide "next run" entry belongs to this horse. */
export function isNextRunForHorse(
	nextRun: NextRunEntry | null | undefined,
	horseId: string,
): boolean {
	return nextRun?.horseId === horseId;
}
