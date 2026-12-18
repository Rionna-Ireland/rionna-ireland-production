/**
 * Horse detail view model (web port of rionna-mobile `stables/lib/horse-facts.ts`).
 *
 * Built on the server from the `horses.find` + `horses.updates` payloads into
 * plain, serialisable data (the raw entry rows carry Prisma Decimals, which
 * can't cross into a client component). Dates are formatted in Irish time so
 * server rendering doesn't depend on the host's timezone.
 */

import { raceOutcomeLabel } from "@repo/utils";

import { firstPhotoUrl } from "../my-horses-section-logic";

export type HorseStatus = "IN_TRAINING" | "PRE_TRAINING" | "REHAB" | "RETIRED" | "SOLD";
export type HorseUpdateType = "trainer" | "wellbeing" | "general" | "race";
export type PedigreeKey = "sire" | "dam" | "damsire" | "foaled";
export type VetStatus = "ALL_CLEAR" | "MONITORING" | "TREATMENT";
export type TrainingLoad = "RESTING" | "LIGHT" | "BUILDING" | "FULL";

type DateLike = Date | string;

/** The fields of the `horses.find` payload this page reads. */
export interface HorseDetailSource {
	id: string;
	name: string;
	status: HorseStatus;
	inviteOnly: boolean;
	isFollowing: boolean;
	photos: unknown;
	profileLine: string | null;
	story?: string | null;
	bio?: string | null;
	pedigree?: unknown;
	foaledOn?: DateLike | null;
	foaledPlace?: string | null;
	foaledCountry?: string | null;
	trainer?: { name: string; location?: string | null } | null;
	wellbeing?: {
		vetCheckStatus?: VetStatus | null;
		vetCheckedAt?: DateLike | null;
		trainingLoad?: TrainingLoad | null;
		retirementPlan?: string | null;
	} | null;
	entries?: Array<{
		id: string;
		status: string;
		finishingPosition?: number | null;
		outcomeCode?: string | null;
		fieldSize?: number | null;
		race: {
			postTime: DateLike;
			raceType?: string | null;
			distanceFurlongs?: number | null;
			meeting: { course: { name: string } };
		};
	}>;
}

export interface HorseUpdateSource {
	id: string;
	updateType: HorseUpdateType | null;
	title: string;
	bodyText: string;
	publishedAt: DateLike | null;
}

export interface HorseDetailView {
	id: string;
	name: string;
	photos: string[];
	status: HorseStatus;
	inviteOnly: boolean;
	isFollowing: boolean;
	profileLine: string | null;
	trainerLine: string | null;
	story: string | null;
	pedigree: Array<{ key: PedigreeKey; value: string }>;
	nextEntry: { race: string; when: string; declared: boolean; declaredDate: string } | null;
	results: Array<{
		id: string;
		race: string;
		position: string | null;
		/** Why there is no position ("pulled up"). */
		outcome: string | null;
		field: number | null;
		date: string;
	}>;
	updates: Array<{
		id: string;
		type: HorseUpdateType | null;
		title: string;
		bodyText: string;
		date: string;
	}>;
	vetCheck: { status: VetStatus; date: string | null } | null;
	trainingLoad: TrainingLoad | null;
	retirementPlan: string | null;
	wellbeingUpdates: Array<{ id: string; title: string; date: string }>;
}

const TZ = "Europe/Dublin";
const WELLBEING_ROW_LIMIT = 3;

/** 1 → "1st", 3 → "3rd", 11 → "11th", 22 → "22nd". */
export function ordinal(n: number): string {
	const rem100 = n % 100;
	if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
	const suffix = { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
	return `${n}${suffix}`;
}

/** Furlongs → "7f", "1m", "2m6f". */
export function formatDistance(furlongs: number): string {
	const miles = Math.floor(furlongs / 8);
	const rest = Math.round((furlongs % 8) * 10) / 10;
	if (miles === 0) return `${rest}f`;
	return rest === 0 ? `${miles}m` : `${miles}m${rest}f`;
}

const RACE_TYPE_ABBREVIATIONS: Record<string, string> = {
	maiden: "mdn",
	handicap: "hcap",
	hurdle: "hdl",
	chase: "chase",
	"nh flat": "NHF",
	bumper: "NHF",
};

/** "Leopardstown, 7f mdn" (course, then distance + type when known). */
export function formatRaceDescriptor(
	race: NonNullable<HorseDetailSource["entries"]>[number]["race"],
): string {
	const type = race.raceType?.trim().toLowerCase();
	const detail = [
		race.distanceFurlongs != null ? formatDistance(race.distanceFurlongs) : null,
		type ? (RACE_TYPE_ABBREVIATIONS[type] ?? type) : null,
	]
		.filter(Boolean)
		.join(" ");
	const course = race.meeting.course.name;
	return detail ? `${course}, ${detail}` : course;
}

function dateParts(value: DateLike, timeZone = TZ) {
	const parts = new Intl.DateTimeFormat("en-GB", {
		timeZone,
		weekday: "short",
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date(value));
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
	return {
		weekday: get("weekday"),
		day: Number(get("day")),
		month: get("month"),
		year: get("year"),
		time: `${get("hour")}:${get("minute")}`,
	};
}

/** "21 June". */
function shortDate(value: DateLike): string {
	const d = dateParts(value);
	return `${d.day} ${d.month}`;
}

/** "Calendar day" key in Irish time, comparable as a string. */
function dayKey(value: DateLike): string {
	return new Date(value).toLocaleDateString("en-CA", { timeZone: TZ });
}

function isValidDate(value: DateLike | null | undefined): value is DateLike {
	return value != null && !Number.isNaN(new Date(value).getTime());
}

function pedigreeRows(horse: HorseDetailSource): HorseDetailView["pedigree"] {
	const p = (
		horse.pedigree && typeof horse.pedigree === "object" ? horse.pedigree : {}
	) as Record<string, unknown>;
	const rows: HorseDetailView["pedigree"] = [];
	for (const key of ["sire", "dam", "damsire"] as const) {
		const value = typeof p[key] === "string" ? (p[key] as string).trim() : "";
		if (value) rows.push({ key, value });
	}
	// `foaledOn` is a calendar date stored at UTC midnight: read it in UTC.
	const when = isValidDate(horse.foaledOn)
		? (() => {
				const d = dateParts(horse.foaledOn, "UTC");
				return `${d.month.slice(0, 3)} ${d.year}`;
			})()
		: null;
	const place = horse.foaledPlace?.trim() || horse.foaledCountry?.trim() || null;
	const foaled = [when, place].filter(Boolean).join(" · ");
	if (foaled) rows.push({ key: "foaled", value: foaled });
	return rows;
}

export function buildHorseDetail(
	horse: HorseDetailSource,
	updates: HorseUpdateSource[],
	now: Date = new Date(),
): HorseDetailView {
	const entries = horse.entries ?? [];
	const today = dayKey(now);
	const next = entries
		.filter(
			(e) =>
				(e.status === "DECLARED" || e.status === "ENTERED") &&
				dayKey(e.race.postTime) >= today,
		)
		.sort((a, b) => +new Date(a.race.postTime) - +new Date(b.race.postTime))[0];
	const results = entries
		.filter((e) => e.status === "RAN")
		.sort((a, b) => +new Date(b.race.postTime) - +new Date(a.race.postTime));

	const photos = Array.isArray(horse.photos)
		? horse.photos.map((p) => firstPhotoUrl([p])).filter((u): u is string => !!u)
		: [];
	const trainerName = horse.trainer?.name?.trim();
	const trainerLine = trainerName
		? [trainerName, horse.trainer?.location?.trim()].filter(Boolean).join(", ")
		: null;
	const nextParts = next ? dateParts(next.race.postTime) : null;
	const wb = horse.wellbeing;
	const thisYear = dateParts(now).year;

	return {
		id: horse.id,
		name: horse.name,
		photos,
		status: horse.status,
		inviteOnly: horse.inviteOnly,
		isFollowing: horse.isFollowing,
		profileLine: horse.profileLine,
		trainerLine,
		story: horse.story?.trim() || horse.bio?.trim() || null,
		pedigree: pedigreeRows(horse),
		nextEntry:
			next && nextParts
				? {
						race: formatRaceDescriptor(next.race),
						when: `${nextParts.weekday} ${nextParts.day} ${nextParts.month} · ${nextParts.time}`,
						declared: next.status === "DECLARED",
						declaredDate: `${nextParts.weekday} ${nextParts.day} ${nextParts.month.slice(0, 3)}`,
					}
				: null,
		results: results.map((e) => ({
			id: e.id,
			race: formatRaceDescriptor(e.race),
			position: e.finishingPosition != null ? ordinal(e.finishingPosition) : null,
			outcome: e.finishingPosition == null ? raceOutcomeLabel(e.outcomeCode) : null,
			field: e.fieldSize ?? null,
			date: shortDate(e.race.postTime),
		})),
		updates: updates.map((u) => {
			const date = isValidDate(u.publishedAt) ? dateParts(u.publishedAt) : null;
			return {
				id: u.id,
				type: u.updateType,
				title: u.title,
				bodyText: u.bodyText,
				date: date
					? `${date.day} ${date.month}${date.year === thisYear ? "" : ` ${date.year}`}`
					: "",
			};
		}),
		vetCheck: wb?.vetCheckStatus
			? {
					status: wb.vetCheckStatus,
					date: isValidDate(wb.vetCheckedAt) ? shortDate(wb.vetCheckedAt) : null,
				}
			: null,
		trainingLoad: wb?.trainingLoad ?? null,
		retirementPlan: wb?.retirementPlan?.trim() || null,
		wellbeingUpdates: updates
			.filter((u) => u.updateType === "wellbeing")
			.slice(0, WELLBEING_ROW_LIMIT)
			.map((u) => ({
				id: u.id,
				title: u.title,
				date: isValidDate(u.publishedAt) ? shortDate(u.publishedAt) : "",
			})),
	};
}
