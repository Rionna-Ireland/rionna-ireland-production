import { describe, expect, it } from "vitest";

import {
	buildHorseDetail,
	formatDistance,
	ordinal,
	type HorseDetailSource,
} from "../horse-detail-logic";

const race = (postTime: string) => ({
	postTime,
	raceType: "Maiden",
	distanceFurlongs: 7,
	meeting: { course: { name: "Leopardstown" } },
});

const base: HorseDetailSource = {
	id: "h1",
	name: "Shadowfax",
	status: "IN_TRAINING",
	inviteOnly: false,
	isFollowing: false,
	photos: [{ url: "https://x/a.jpg" }, { url: "https://x/b.jpg" }, { nope: 1 }],
	profileLine: "Bay filly, 3 years old",
};

const NOW = new Date("2026-07-10T09:00:00Z");

describe("horse-detail-logic", () => {
	it("formats ordinals and distances like the app", () => {
		expect([1, 2, 3, 4, 11, 12, 13, 22].map(ordinal)).toEqual([
			"1st",
			"2nd",
			"3rd",
			"4th",
			"11th",
			"12th",
			"13th",
			"22nd",
		]);
		expect([6, 8, 22].map(formatDistance)).toEqual(["6f", "1m", "2m6f"]);
	});

	it("is empty for a horse with nothing but a name", () => {
		const v = buildHorseDetail(base, [], NOW);
		expect(v.photos).toEqual(["https://x/a.jpg", "https://x/b.jpg"]);
		expect(v).toMatchObject({
			story: null,
			pedigree: [],
			nextEntry: null,
			results: [],
			updates: [],
			vetCheck: null,
			trainingLoad: null,
			retirementPlan: null,
			wellbeingUpdates: [],
		});
	});

	it("picks the next entry (today or later, Irish time) and results newest first", () => {
		const v = buildHorseDetail(
			{
				...base,
				entries: [
					{ id: "old", status: "DECLARED", race: race("2026-07-09T14:00:00Z") },
					{ id: "later", status: "ENTERED", race: race("2026-07-20T14:00:00Z") },
					{ id: "next", status: "DECLARED", race: race("2026-07-10T14:05:00Z") },
					{
						id: "r1",
						status: "RAN",
						finishingPosition: 3,
						fieldSize: 11,
						race: race("2026-06-01T14:00:00Z"),
					},
					{
						id: "r3",
						status: "RAN",
						finishingPosition: null,
						outcomeCode: "PU",
						fieldSize: 16,
						race: race("2026-06-22T14:00:00Z"),
					},
					{
						id: "r2",
						status: "RAN",
						finishingPosition: null,
						race: race("2026-06-21T14:00:00Z"),
					},
				],
			},
			[],
			NOW,
		);
		expect(v.nextEntry).toEqual({
			race: "Leopardstown, 7f mdn",
			when: "Fri 10 July · 15:05",
			declared: true,
			declaredDate: "Fri 10 Jul",
		});
		expect(v.results.map((r) => [r.id, r.position, r.field, r.date])).toEqual([
			["r3", null, 16, "22 June"],
			["r2", null, null, "21 June"],
			["r1", "3rd", 11, "1 June"],
		]);
		expect(v.results.map((r) => r.outcome)).toEqual(["pulled up", null, null]);
	});

	it("builds story, pedigree and wellbeing", () => {
		const v = buildHorseDetail(
			{
				...base,
				bio: " Short bio ",
				pedigree: { sire: "Galileo", dam: "", damsire: "Danehill" },
				foaledOn: "2023-05-12T00:00:00Z",
				foaledCountry: "IRE",
				wellbeing: {
					vetCheckStatus: "ALL_CLEAR",
					vetCheckedAt: "2026-07-01T10:00:00Z",
					trainingLoad: "BUILDING",
					retirementPlan: "  Retire to stud  ",
				},
			},
			[
				{
					id: "u1",
					updateType: "wellbeing",
					title: "Sound",
					bodyText: "b",
					publishedAt: "2026-07-05T10:00:00Z",
				},
				{
					id: "u2",
					updateType: "general",
					title: "Worked",
					bodyText: "b",
					publishedAt: "2025-11-05T10:00:00Z",
				},
			],
			NOW,
		);
		expect(v.story).toBe("Short bio");
		expect(v.pedigree).toEqual([
			{ key: "sire", value: "Galileo" },
			{ key: "damsire", value: "Danehill" },
			{ key: "foaled", value: "May 2023 · IRE" },
		]);
		expect(v.vetCheck).toEqual({ status: "ALL_CLEAR", date: "1 July" });
		expect(v.trainingLoad).toBe("BUILDING");
		expect(v.retirementPlan).toBe("Retire to stud");
		expect(v.wellbeingUpdates).toEqual([{ id: "u1", title: "Sound", date: "5 July" }]);
		expect(v.updates.map((u) => u.date)).toEqual(["5 July", "5 November 2025"]);
	});
});
