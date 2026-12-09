import { getHorseFollowsEnabledProcedure } from "@repo/api/modules/racing/horses/procedures/get-horse-follows-enabled";
import { getHorseUpdatesProcedure } from "@repo/api/modules/racing/horses/procedures/get-horse-updates";
import { getPublishedHorse } from "@repo/api/modules/racing/horses/procedures/get-published-horse";

import { buildHorseDetail, type HorseDetailView } from "./horse-detail-logic";

/**
 * Server loader for the member horse page. `null` means "show a 404": the
 * API's NOT_FOUND (unpublished, or invite-only and not followed) or a horse
 * from another org. Updates and the follow kill switch are optional chrome.
 */
export async function loadHorseDetail(
	horseId: string,
	organizationId: string,
	headers: Headers,
): Promise<{ horse: HorseDetailView; followsEnabled: boolean } | null> {
	const callable = { context: { headers } };
	let horse: Awaited<ReturnType<ReturnType<typeof getPublishedHorse.callable>>>;
	try {
		horse = await getPublishedHorse.callable(callable)({ horseId });
	} catch (error) {
		if ((error as { code?: unknown } | null)?.code === "NOT_FOUND") return null;
		throw error;
	}
	if (horse.organizationId !== organizationId) return null;

	const [updates, followsEnabled] = await Promise.all([
		getHorseUpdatesProcedure
			.callable(callable)({ horseId, organizationId })
			.catch(() => []),
		getHorseFollowsEnabledProcedure
			.callable(callable)({ organizationId })
			.then((r) => r.enabled)
			.catch(() => true),
	]);

	return { horse: buildHorseDetail(horse, updates), followsEnabled };
}
