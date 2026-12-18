/**
 * Results checker
 *
 * Finds races past their postTime where entries don't have results yet,
 * fetches results from the provider, and fires result pushes.
 *
 * @see Architecture/specs/S1-07-ingest-worker.md §8
 */

import { db } from "@repo/database";
import { logger } from "@repo/logs";

import type { RacingDataProvider } from "../provider/types";
import { handleStatusTransition } from "./transitions";

export async function checkForResults(
	organizationId: string,
	provider: RacingDataProvider,
): Promise<void> {
	// FABLE_AUDIT P6: give up on races with no result after 48h — an abandoned
	// race would otherwise be re-polled every 15 minutes forever (~96 provider
	// calls/day in perpetuity).
	const RESULT_POLL_WINDOW_MS = 48 * 60 * 60 * 1000;
	const now = new Date();
	const pendingRaces = await db.race.findMany({
		where: {
			organizationId,
			postTime: { lt: now, gte: new Date(now.getTime() - RESULT_POLL_WINDOW_MS) },
			entries: {
				some: {
					status: { in: ["DECLARED", "ENTERED"] },
					finishingPosition: null,
				},
			},
		},
		include: {
			entries: { include: { horse: true, jockey: true } },
			meeting: { include: { course: true } },
		},
	});

	for (const race of pendingRaces) {
		try {
			const result = await provider.getRaceResult(race.providerEntityId!);
			if (!result) continue;

			for (const entryResult of result.entries) {
				const raceEntry = race.entries.find(
					(e) => e.providerEntityId === entryResult.providerEntryId,
				);
				if (!raceEntry) continue;

				let horseSnapshot: {
					nextEntryId: string | null;
					latestEntryId: string | null;
				} | null = null;

				try {
					horseSnapshot = await db.horse.findUnique({
						where: { id: raceEntry.horse.id },
						select: { nextEntryId: true, latestEntryId: true },
					});

					const updated = await db.raceEntry.update({
						where: { id: raceEntry.id },
						data: {
							status: "RAN",
							finishingPosition: entryResult.finishingPosition ?? null,
							outcomeCode: entryResult.outcomeCode ?? null,
							beatenLengths: entryResult.beatenLengths ?? null,
							ratingAchieved: entryResult.ratingAchieved ?? null,
							timeformComment: entryResult.timeformComment ?? null,
							performanceRating: entryResult.performanceRating ?? null,
							starRating: entryResult.starRating ?? null,
							// S13-10: runner count; keep any existing value if absent.
							...(result.fieldSize != null ? { fieldSize: result.fieldSize } : {}),
						},
					});

					await handleStatusTransition(
						organizationId,
						{
							id: raceEntry.horse.id,
							name: raceEntry.horse.name,
							photos: raceEntry.horse.photos,
						},
						{
							id: race.id,
							name: race.name,
							postTime: race.postTime,
							courseName: race.meeting.course.name,
							distanceFurlongs: race.distanceFurlongs ?? null,
							goingDescription: race.goingDescription ?? null,
						},
						{
							...updated,
							finishingPosition: entryResult.finishingPosition ?? null,
							outcomeCode: entryResult.outcomeCode ?? null,
							jockeyName: raceEntry.jockey?.name ?? null,
						},
						raceEntry.status,
						result.entries.length,
					);
				} catch (error) {
					try {
						// FABLE_AUDIT C5: the transition may have written a push marker
						// before a later step threw. Union pre-transition and current
						// markers instead of restoring the old value — re-firing a push
						// that already went out is worse than skipping the retry.
						const current = await db.raceEntry.findUnique({
							where: { id: raceEntry.id },
							select: { notifiedStates: true },
						});
						const preMarkers = (raceEntry.notifiedStates as string[] | null) ?? [];
						const currentMarkers = (current?.notifiedStates as string[] | null) ?? [];
						await db.raceEntry.update({
							where: { id: raceEntry.id },
							data: {
								status: raceEntry.status,
								finishingPosition: raceEntry.finishingPosition,
								outcomeCode: raceEntry.outcomeCode,
								beatenLengths: raceEntry.beatenLengths,
								ratingAchieved: raceEntry.ratingAchieved,
								timeformComment: raceEntry.timeformComment,
								performanceRating: raceEntry.performanceRating,
								starRating: raceEntry.starRating,
								notifiedStates: [...new Set([...preMarkers, ...currentMarkers])],
							},
						});

						if (horseSnapshot) {
							await db.horse.update({
								where: { id: raceEntry.horse.id },
								data: horseSnapshot,
							});
						}
					} catch (rollbackError) {
						logger.error(`Failed to roll back result transition for race ${race.id}`, {
							rollbackError,
						});
					}

					logger.error(
						`Result transition failed for horse ${raceEntry.horse.name} (${raceEntry.horse.id}) in race ${race.id}`,
						{ error },
					);
				}
			}
		} catch (error) {
			logger.error(`Result check failed for race ${race.id}`, { error });
		}
	}

	// W-11: a race drops off the racecards after midnight, so ingest-horse stops
	// retrying a failed result post. Retry it here for recent races; the push
	// marker is already set, so handleStatusTransition only re-attempts the post.
	const CIRCLE_RETRY_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
	const ranEntries = await db.raceEntry.findMany({
		where: {
			organizationId,
			status: "RAN",
			race: { postTime: { gte: new Date(now.getTime() - CIRCLE_RETRY_WINDOW_MS) } },
		},
		include: {
			horse: true,
			jockey: true,
			race: { include: { meeting: { include: { course: true } } } },
		},
	});
	for (const entry of ranEntries) {
		const markers = (entry.notifiedStates as string[] | null) ?? [];
		if (!markers.includes("RAN") || markers.includes("circle:RAN")) continue;
		await handleStatusTransition(
			organizationId,
			{ id: entry.horse.id, name: entry.horse.name, photos: entry.horse.photos },
			{
				id: entry.race.id,
				name: entry.race.name,
				postTime: entry.race.postTime,
				courseName: entry.race.meeting.course.name,
				distanceFurlongs: entry.race.distanceFurlongs ?? null,
				goingDescription: entry.race.goingDescription ?? null,
			},
			{ ...entry, jockeyName: entry.jockey?.name ?? null },
			"RAN",
		);
	}
}
