import { describe, expect, it } from "vitest";

import {
	applyFollowToggle,
	countFollowing,
	firstPhotoUrl,
	isDisabledFollowResult,
	isNextRunForHorse,
	isPendingForHorse,
	shouldHideSection,
	type FollowableHorse,
} from "../my-horses-section-logic";

const horses: FollowableHorse[] = [
	{ id: "h1", name: "Shadowfax", isFollowing: true },
	{ id: "h2", name: "Bucephalus", isFollowing: false },
];

describe("applyFollowToggle", () => {
	it("flips the targeted horse's follow state, leaving the rest untouched", () => {
		expect(applyFollowToggle(horses, "h2", true)).toEqual([
			{ id: "h1", name: "Shadowfax", isFollowing: true },
			{ id: "h2", name: "Bucephalus", isFollowing: true },
		]);
	});

	it("is a no-op for an unknown horse id", () => {
		expect(applyFollowToggle(horses, "unknown", true)).toEqual(horses);
	});

	it("passes through undefined (no cached list yet)", () => {
		expect(applyFollowToggle(undefined, "h1", true)).toBeUndefined();
	});
});

describe("countFollowing", () => {
	it("counts followed horses", () => {
		expect(countFollowing(horses)).toBe(1);
	});

	it("is 0 for undefined or empty", () => {
		expect(countFollowing(undefined)).toBe(0);
		expect(countFollowing([])).toBe(0);
	});
});

describe("shouldHideSection", () => {
	it("hides once loaded with zero published horses", () => {
		expect(shouldHideSection(false, [])).toBe(true);
		expect(shouldHideSection(false, undefined)).toBe(true);
	});

	it("does not hide while loading, even with no data yet", () => {
		expect(shouldHideSection(true, undefined)).toBe(false);
	});

	it("does not hide once loaded with horses present", () => {
		expect(shouldHideSection(false, horses)).toBe(false);
	});
});

describe("isPendingForHorse", () => {
	it("is true only when pending and variables match the horse id", () => {
		expect(isPendingForHorse({ isPending: true, variables: { horseId: "h1" } }, "h1")).toBe(
			true,
		);
	});

	it("is false when pending for a different horse", () => {
		expect(isPendingForHorse({ isPending: true, variables: { horseId: "h2" } }, "h1")).toBe(
			false,
		);
	});

	it("is false when not pending", () => {
		expect(isPendingForHorse({ isPending: false, variables: { horseId: "h1" } }, "h1")).toBe(
			false,
		);
	});

	it("is false when no variables are set yet", () => {
		expect(isPendingForHorse({ isPending: true, variables: undefined }, "h1")).toBe(false);
	});
});

describe("firstPhotoUrl", () => {
	it("returns the first photo's url", () => {
		expect(firstPhotoUrl([{ url: "https://example.com/a.jpg" }, { url: "b.jpg" }])).toBe(
			"https://example.com/a.jpg",
		);
	});

	it("returns null for an empty or missing array", () => {
		expect(firstPhotoUrl([])).toBeNull();
		expect(firstPhotoUrl(undefined)).toBeNull();
		expect(firstPhotoUrl(null)).toBeNull();
	});

	it("returns null for malformed entries", () => {
		expect(firstPhotoUrl("not-an-array")).toBeNull();
		expect(firstPhotoUrl([{}])).toBeNull();
	});
});

describe("isDisabledFollowResult", () => {
	it("is true for the org-disabled-kill-switch payload", () => {
		expect(isDisabledFollowResult({ ok: false, disabled: true })).toBe(true);
	});

	it("is false for a successful follow/unfollow payload", () => {
		expect(isDisabledFollowResult({ ok: true, isFollowing: true })).toBe(false);
		expect(isDisabledFollowResult({ ok: true, isFollowing: false })).toBe(false);
	});

	it("is false for missing/malformed data", () => {
		expect(isDisabledFollowResult(undefined)).toBe(false);
		expect(isDisabledFollowResult(null)).toBe(false);
		expect(isDisabledFollowResult({})).toBe(false);
		expect(isDisabledFollowResult("nope")).toBe(false);
	});
});

describe("isNextRunForHorse", () => {
	it("matches when the next-run entry belongs to this horse", () => {
		expect(isNextRunForHorse({ horseId: "h1" }, "h1")).toBe(true);
	});

	it("does not match a different horse, or a missing next run", () => {
		expect(isNextRunForHorse({ horseId: "h1" }, "h2")).toBe(false);
		expect(isNextRunForHorse(null, "h1")).toBe(false);
		expect(isNextRunForHorse(undefined, "h1")).toBe(false);
	});
});
