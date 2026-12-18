import { call } from "@orpc/server";
import type { OrganizationMetadata } from "@repo/database/types";
import { logger } from "@repo/logs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
	mockGetSession,
	mockOrgFindUnique,
	mockMemberFindFirst,
	mockGetMemberToken,
	mockHorseFindMany,
	mockHorseFindFirst,
	mockGetFollowedHorseIds,
	mockParseOrgMetadata,
	mockGetVisiblePolls,
	mockBuildPollCards,
	mockGetStoryFeedItems,
	mockMemberPostFindMany,
} = vi.hoisted(() => ({
	mockGetSession: vi.fn(),
	mockOrgFindUnique: vi.fn(),
	mockMemberFindFirst: vi.fn(),
	mockGetMemberToken: vi.fn(),
	mockHorseFindMany: vi.fn(),
	mockHorseFindFirst: vi.fn(),
	mockGetFollowedHorseIds: vi.fn(),
	mockParseOrgMetadata: vi.fn(
		(): OrganizationMetadata => ({ circle: { communityDomain: "community.rionna.com" } }),
	),
	mockGetVisiblePolls: vi.fn(async (): Promise<unknown[]> => []),
	mockBuildPollCards: vi.fn(async (): Promise<unknown[]> => []),
	mockGetStoryFeedItems: vi.fn(async (): Promise<unknown[]> => []),
	mockMemberPostFindMany: vi.fn(),
}));

vi.mock("@repo/auth", () => ({
	auth: { api: { getSession: mockGetSession } },
}));

vi.mock("@repo/database", () => ({
	db: {
		organization: { findUnique: mockOrgFindUnique },
		member: { findFirst: mockMemberFindFirst },
		horse: { findMany: mockHorseFindMany, findFirst: mockHorseFindFirst },
		memberPost: { findMany: mockMemberPostFindMany },
	},
	parseOrgMetadata: mockParseOrgMetadata,
	getVisiblePolls: mockGetVisiblePolls,
}));

vi.mock("../../polls/lib/build-poll-cards", () => ({
	buildPollCards: mockBuildPollCards,
}));

vi.mock("../lib/story-feed-items", () => ({
	getStoryFeedItems: mockGetStoryFeedItems,
}));

vi.mock("../../racing/horses/lib/horse-follows", () => ({
	getFollowedHorseIds: mockGetFollowedHorseIds,
}));

vi.mock("@repo/logs", () => ({
	logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), log: vi.fn() },
}));

vi.mock("@repo/payments/lib/circle", () => ({
	circleFetch: (url: string, init?: RequestInit) => fetch(url, init),
	clearCachedMemberToken: vi.fn(),
	createCircleService: vi.fn(() => ({ getMemberToken: mockGetMemberToken })),
	getCircleHeadlessApiBaseUrl: vi.fn(() => "https://app.circle.so/api/headless/v1"),
	buildCircleCommunityTargetUrl: vi.fn(() => "https://community.rionna.com/c/x/y"),
}));

import { clearCachedMemberToken } from "@repo/payments/lib/circle";

import {
	clearMemberFeedCache,
	invalidateMemberFeedCache,
	writeMemberFeedBuffer,
} from "../lib/member-feed-cache";
import type { MemberFeedItem } from "../lib/parse-post";
import { getMemberFeed } from "../procedures/get-member-feed";

const ORG_ID = "org1";
const USER = { id: "u1", email: "u1@test.com", name: "User One", role: "user" };
const SESSION = { id: "s1", activeOrganizationId: ORG_ID };
const ctx = { context: { headers: new Headers() } };

const SPACES = [
	{ id: 9, name: "Laska", slug: "laska", space_type: "basic" },
	{ id: 10, name: "Announcements", slug: "ann", space_type: "basic" },
	{ id: 99, name: "Chat", slug: "chat", space_type: "chat" }, // excluded
];

// posts per space id (note: these omit `space` to exercise space-context injection)
const POSTS: Record<string, { records: Array<Record<string, unknown>> }> = {
	9: {
		records: [
			{
				id: 1,
				name: "Older",
				body: { html: "<p>a</p>" },
				body_plain_text: "a",
				created_at: "2026-07-01T08:00:00Z",
			},
		],
	},
	10: {
		records: [
			{
				id: 2,
				name: "Newer",
				body: { html: "<p>b</p>" },
				body_plain_text: "b",
				created_at: "2026-07-01T09:00:00Z",
			},
		],
	},
};

function routeFetch(
	spacesResp: { ok: boolean; status: number; records?: unknown[] } = {
		ok: true,
		status: 200,
		records: SPACES,
	},
) {
	return vi.fn(async (url) => {
		const u = String(url);
		if (u.includes("/spaces?")) {
			return {
				ok: spacesResp.ok,
				status: spacesResp.status,
				json: async () => ({ records: spacesResp.records ?? [] }),
			};
		}
		const m = u.match(/\/spaces\/(\d+)\/posts/);
		if (m) {
			return { ok: true, status: 200, json: async () => POSTS[m[1]] ?? { records: [] } };
		}
		return { ok: false, status: 404, json: async () => ({}) };
	});
}

describe("getMemberFeed (spaces aggregation)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
	});

	it("merges posts across the member's post spaces, newest first", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2", "1"]); // 09:00 before 08:00
		expect(res.items[0]).toMatchObject({ id: "2", spaceId: "10", title: "Newer" });
		expect(res.hasNextPage).toBe(false);
	});

	it("merges open polls into the feed as kind:poll items, newest first", async () => {
		mockGetVisiblePolls.mockResolvedValue([{ id: "p1" }]);
		mockBuildPollCards.mockResolvedValue([
			{
				id: "p1",
				question: "Which charity next?",
				scope: "club",
				circleSpaceId: null,
				status: "open",
				publishedAt: "2099-01-01T00:00:00.000Z",
				closesAt: null,
				options: [],
				myVoteOptionId: null,
				results: null,
			},
		]);
		vi.stubGlobal("fetch", routeFetch());
		const result = await call(getMemberFeed, { organizationId: ORG_ID }, ctx);
		expect(result.items[0]).toMatchObject({ id: "poll:p1", kind: "poll" });
		expect(mockGetVisiblePolls).toHaveBeenCalledWith(
			expect.objectContaining({ organizationId: ORG_ID, spaceIds: ["9", "10"] }),
		);
	});

	it("fails open when the poll merge throws — serves the Circle feed without polls", async () => {
		mockGetVisiblePolls.mockRejectedValue(new Error("db down"));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2", "1"]);
		expect(res.items.some((i) => i.kind === "poll")).toBe(false);
		expect(logger.warn).toHaveBeenCalledWith(
			"[MemberFeed] poll merge failed; serving feed without polls",
			expect.objectContaining({
				organizationId: ORG_ID,
				userId: USER.id,
				error: "Error: db down",
			}),
		);
	});

	it("merges published stories into the feed as kind:story items, newest first", async () => {
		mockGetStoryFeedItems.mockResolvedValue([
			{
				id: "story:n1",
				kind: "story",
				story: { slug: "galway-recap", category: null },
				spaceId: null,
				spaceName: "News",
				title: "Galway recap",
				excerpt: "Three winners",
				imageUrl: null,
				createdAt: "2026-07-01T08:30:00.000Z",
				authorName: "Emma",
				commentCount: 0,
				likeCount: 0,
				isLiked: false,
				url: null,
			},
		]);
		vi.stubGlobal("fetch", routeFetch());
		const result = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(result.ok).toBe(true);
		// 09:00 (post 2), 08:30 (story), 08:00 (post 1)
		expect(result.items.map((i) => i.id)).toEqual(["2", "story:n1", "1"]);
		expect(mockGetStoryFeedItems).toHaveBeenCalledWith(
			expect.objectContaining({ organizationId: ORG_ID }),
		);
	});

	it("fails open when the story merge throws — serves the feed without stories", async () => {
		mockGetStoryFeedItems.mockRejectedValue(new Error("db down"));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2", "1"]);
		expect(res.items.some((i) => i.kind === "story")).toBe(false);
		expect(logger.warn).toHaveBeenCalledWith(
			"[MemberFeed] story merge failed; serving feed without stories",
			expect.objectContaining({
				organizationId: ORG_ID,
				userId: USER.id,
				error: "Error: db down",
			}),
		);
	});

	it("skips the story lookup when the news kill-switch is off", async () => {
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
			features: { news: false },
		});
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.some((i) => i.kind === "story")).toBe(false);
		expect(mockGetStoryFeedItems).not.toHaveBeenCalled();
	});

	it("injects space context when a post omits it", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.items.find((i) => i.id === "1")).toMatchObject({
			spaceId: "9",
			spaceName: "Laska",
		});
	});

	it("paginates over the merged buffer", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const p1 = await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 1 }, ctx);
		expect(p1.items.map((i) => i.id)).toEqual(["2"]);
		expect(p1.hasNextPage).toBe(true);
		const p2 = await call(getMemberFeed, { organizationId: ORG_ID, page: 2, perPage: 1 }, ctx);
		expect(p2.items.map((i) => i.id)).toEqual(["1"]);
		expect(p2.hasNextPage).toBe(false);
	});

	it("returns ok:false when the spaces call fails", async () => {
		vi.stubGlobal("fetch", routeFetch({ ok: false, status: 500 }));
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res).toMatchObject({ ok: false, items: [], hasNextPage: false });
	});

	it("drops a cached member token Circle rejects with 401", async () => {
		mockGetMemberToken.mockResolvedValue({
			ok: true,
			data: { accessToken: "jwt", fromCache: true },
		});
		vi.stubGlobal("fetch", routeFetch({ ok: false, status: 401 }));
		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		expect(vi.mocked(clearCachedMemberToken)).toHaveBeenCalledWith("82236270");
	});

	it("returns ok:true items:[] when the member has no circleMemberId", async () => {
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: null }); // paying, Circle not provisioned
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res).toMatchObject({ ok: true, items: [] });
	});

	it("refuses a cancelled member before touching Circle (W-04)", async () => {
		mockMemberFindFirst.mockResolvedValue(null);
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);
		await expect(
			call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx),
		).rejects.toMatchObject({ code: "FORBIDDEN", data: { reason: "membership_inactive" } });
		expect(fetchSpy).not.toHaveBeenCalled();
	});
});

describe("getMemberFeed (horse follow filter)", () => {
	// Space 9 ("Laska") is a horse space (horse "horse-1"); space 10 ("Announcements") is not a horse space.
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([{ id: "horse-1", circleSpaceId: "9" }]);
	});

	it("excludes posts from an unfollowed horse space", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2"]); // space 10 only; space 9 dropped
	});

	it("includes posts from a followed horse space", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["horse-1"]));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id).sort()).toEqual(["1", "2"]);
	});

	it("always includes non-horse spaces regardless of follows", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.items.some((i) => i.id === "2")).toBe(true); // space 10 (non-horse) always present
	});

	it("privacy fails closed: hides all horse spaces (but keeps non-horse spaces) when the follow lookup throws", async () => {
		// horse-1's inviteOnly status is unknown from this point of view (the
		// follow lookup is what would tell us whether the caller can see it) —
		// an error here must never widen access, so every horse space is
		// hidden, not just invite-only ones. Space 10 (non-horse) is unaffected.
		mockGetFollowedHorseIds.mockRejectedValue(new Error("db down"));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2"]);
	});

	it("privacy fails closed: returns the fail() shape when the horse-map lookup itself throws — no space is shown, invite-only or not", async () => {
		// Without the horse map we cannot classify ANY space as horse vs.
		// non-horse, so we can't safely show anything — the scoped fallback
		// (hide horse spaces, keep non-horse spaces) isn't available here.
		mockHorseFindMany.mockRejectedValue(new Error("db down"));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res).toMatchObject({ ok: false, items: [], hasNextPage: false });
		expect(mockGetFollowedHorseIds).not.toHaveBeenCalled();
	});

	it("coerces numeric Circle space ids against string-stored horse.circleSpaceId", async () => {
		// SPACES has { id: 9, ... } (numeric); horse.circleSpaceId is stored as the string "9".
		mockGetFollowedHorseIds.mockResolvedValue(new Set()); // not followed -> space 9 must be dropped
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.items.some((i) => i.spaceId === "9")).toBe(false);
	});
});

describe("getMemberFeed (S9-05 invite-only gating — merged path)", () => {
	// Space 9 ("Laska") is horse-1's space, marked invite-only; space 10 is not a horse space.
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([
			{ id: "horse-1", circleSpaceId: "9", inviteOnly: true },
		]);
	});

	it("excludes an invite-only horse space the caller does not follow", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2"]); // space 9 (invite-only, unfollowed) dropped
	});

	it("includes an invite-only horse space the caller follows", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["horse-1"]));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id).sort()).toEqual(["1", "2"]);
	});

	it("excludes the invite-only space even when the horseFollows kill-switch is off (S8-04 §5 independence)", async () => {
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
			features: { horseFollows: false },
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set()); // not followed
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2"]); // invite-only space still dropped
	});

	it("still includes a followed invite-only space when the kill-switch is off", async () => {
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
			features: { horseFollows: false },
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["horse-1"]));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id).sort()).toEqual(["1", "2"]);
	});
});

describe("getMemberFeed (S8-04 §5 kill-switch)", () => {
	// Same fixture as the horse-follow-filter suite: space 9 is horse-1's
	// space, space 10 is not a horse space.
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([{ id: "horse-1", circleSpaceId: "9" }]);
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
			features: { horseFollows: false },
		});
	});

	it("bypasses the follow filter entirely — every horse space shown, not an empty feed", async () => {
		mockGetFollowedHorseIds.mockResolvedValue(new Set()); // not followed — would normally be dropped
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id).sort()).toEqual(["1", "2"]); // space 9 no longer dropped
		expect(mockGetFollowedHorseIds).not.toHaveBeenCalled();
	});
});

describe("getMemberFeed (buffer cache — FABLE_AUDIT P4/C8)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
	});

	it("serves later pages from the cached buffer without re-fetching Circle", async () => {
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const p1 = await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 1 }, ctx);
		expect(p1.items.map((i) => i.id)).toEqual(["2"]);
		const fetchesAfterP1 = fetchSpy.mock.calls.length;

		const p2 = await call(getMemberFeed, { organizationId: ORG_ID, page: 2, perPage: 1 }, ctx);
		expect(p2.items.map((i) => i.id)).toEqual(["1"]);
		expect(p2.hasNextPage).toBe(false);
		expect(fetchSpy.mock.calls.length).toBe(fetchesAfterP1); // no extra Circle traffic
	});

	it("rebuilds the buffer after the TTL expires", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		try {
			const fetchSpy = routeFetch();
			vi.stubGlobal("fetch", fetchSpy);

			await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
			const fetchesAfterP1 = fetchSpy.mock.calls.length;

			vi.advanceTimersByTime(61_000);
			await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
			expect(fetchSpy.mock.calls.length).toBeGreaterThan(fetchesAfterP1);
		} finally {
			vi.useRealTimers();
		}
	});

	it("does not cache a failed build", async () => {
		vi.stubGlobal("fetch", routeFetch({ ok: false, status: 500 }));
		const fail = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(fail.ok).toBe(false);

		vi.stubGlobal("fetch", routeFetch());
		const retry = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(retry.ok).toBe(true);
		expect(retry.items.length).toBe(2);
	});

	it("invalidateMemberFeedCache forces a rebuild for that member", async () => {
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		const fetchesAfterP1 = fetchSpy.mock.calls.length;

		invalidateMemberFeedCache(USER.id, ORG_ID);
		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		expect(fetchSpy.mock.calls.length).toBeGreaterThan(fetchesAfterP1);
	});

	it("filters the cached buffer before slicing (S12-02b)", async () => {
		// 30 items across two spaces, alternating: "1", "2", "1", "2", ...
		const buffered: MemberFeedItem[] = Array.from({ length: 30 }, (_, n) => ({
			id: `item-${n}`,
			spaceId: n % 2 === 0 ? "1" : "2",
			kind: "post",
			title: `item-${n}`,
			excerpt: null,
			createdAt: null,
			spaceName: null,
			authorName: null,
			commentCount: 0,
			likeCount: 0,
			isLiked: false,
			imageUrl: null,
			url: null,
		}));
		writeMemberFeedBuffer(USER.id, ORG_ID, buffered);

		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const page2 = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 2, perPage: 10, filterSpaceIds: ["1"] },
			ctx,
		);
		// Filtered list is the 15 items with spaceId "1" (item-0, item-2, ..., item-28);
		// page 2 of perPage 10 slices indices [10, 20) of that filtered list.
		expect(page2.items.map((i) => i.id)).toEqual([
			"item-20",
			"item-22",
			"item-24",
			"item-26",
			"item-28",
		]);
		expect(page2.hasNextPage).toBe(false);
		expect(fetchSpy).not.toHaveBeenCalled(); // served entirely from the cached buffer
	});

	it("caches per member — another user does not hit this user's buffer", async () => {
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		const fetchesAfterP1 = fetchSpy.mock.calls.length;

		mockGetSession.mockResolvedValue({
			user: { ...USER, id: "u2" },
			session: SESSION,
		});
		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		expect(fetchSpy.mock.calls.length).toBeGreaterThan(fetchesAfterP1);
	});
});

describe("getMemberFeed (single-space feed — horse discussion)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue({ id: "horse-1", inviteOnly: false });
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([{ id: "horse-1", circleSpaceId: "9" }]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
	});

	it("returns only the requested space's posts", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["1"]);
		expect(res.items[0]).toMatchObject({ spaceId: "9" });
	});

	it("shows an unfollowed horse space — explicit navigation bypasses the follow filter", async () => {
		// horse-1 (space 9) is NOT followed, but the member opened its discussion directly.
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.items.map((i) => i.id)).toEqual(["1"]);
	});

	it("does not serve a space feed from the merged buffer, nor pollute it", async () => {
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		// Prime the merged buffer.
		const merged = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(merged.items.length).toBeGreaterThan(0);
		const fetchesAfterMerged = fetchSpy.mock.calls.length;

		// Space call must hit Circle (not the buffer) and return only space 9.
		const space = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(space.items.map((i) => i.id)).toEqual(["1"]);
		expect(fetchSpy.mock.calls.length).toBeGreaterThan(fetchesAfterMerged);

		// And the merged buffer must still serve the full merged feed afterwards.
		const mergedAgain = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(mergedAgain.items.length).toBe(merged.items.length);
	});

	it("returns ok:false when the space posts fetch fails", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
		);
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res).toMatchObject({ ok: false, items: [] });
	});

	it("prepends a space-scope poll card on page 1", async () => {
		mockGetVisiblePolls.mockResolvedValue([{ id: "p1", scope: "space", circleSpaceId: "9" }]);
		mockBuildPollCards.mockResolvedValue([
			{
				id: "p1",
				question: "Which race next?",
				scope: "space",
				circleSpaceId: "9",
				status: "open",
				publishedAt: "2099-01-01T00:00:00.000Z",
				closesAt: null,
				options: [],
				myVoteOptionId: null,
				results: null,
			},
		]);
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items[0]).toMatchObject({ id: "poll:p1", kind: "poll" });
		expect(res.items.map((i) => i.id)).toEqual(["poll:p1", "1"]);
		expect(mockGetVisiblePolls).toHaveBeenCalledWith(
			expect.objectContaining({ spaceIds: ["9"] }),
		);
	});

	it("does not include a club-scope poll in the space view", async () => {
		mockGetVisiblePolls.mockResolvedValue([
			{ id: "p-club", scope: "club", circleSpaceId: null },
		]);
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.some((i) => i.kind === "poll")).toBe(false);
		expect(res.items.map((i) => i.id)).toEqual(["1"]);
	});

	it("does not merge polls on page 2 of a space", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 2, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.some((i) => i.kind === "poll")).toBe(false);
		expect(mockGetVisiblePolls).not.toHaveBeenCalled();
	});

	it("fails open when the space poll merge throws — serves the space posts without polls", async () => {
		mockGetVisiblePolls.mockRejectedValue(new Error("db down"));
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["1"]);
		expect(res.items.some((i) => i.kind === "poll")).toBe(false);
		expect(logger.warn).toHaveBeenCalledWith(
			"[MemberFeed] space poll merge failed; serving space without polls",
			expect.objectContaining({
				organizationId: ORG_ID,
				userId: USER.id,
				spaceId: "9",
				error: "Error: db down",
			}),
		);
	});

	it("skips the poll lookup when the polls kill-switch is off", async () => {
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
			features: { polls: false },
		});
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.some((i) => i.kind === "poll")).toBe(false);
		expect(mockGetVisiblePolls).not.toHaveBeenCalled();
	});

	it("does not merge stories into the space view", async () => {
		mockGetStoryFeedItems.mockResolvedValue([
			{
				id: "story:n1",
				kind: "story",
				story: { slug: "galway-recap", category: null },
				spaceId: null,
				spaceName: "News",
				title: "Galway recap",
				excerpt: null,
				imageUrl: null,
				createdAt: "2026-09-01T00:00:00.000Z",
				authorName: null,
				commentCount: 0,
				likeCount: 0,
				isLiked: false,
				url: null,
			},
		]);
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);
		expect(res.ok).toBe(true);
		expect(res.items.some((i) => i.kind === "story")).toBe(false);
		expect(mockGetStoryFeedItems).not.toHaveBeenCalled();
	});
});

describe("getMemberFeed (S9-05 invite-only gating — spaceId branch)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
	});

	it("returns the empty shape for an invite-only space the caller does not follow, without hitting Circle", async () => {
		mockHorseFindFirst.mockResolvedValue({ id: "horse-1", inviteOnly: true });
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);

		expect(res).toMatchObject({ ok: true, items: [], hasNextPage: false });
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it("returns the space's posts for an invite-only space the caller follows", async () => {
		mockHorseFindFirst.mockResolvedValue({ id: "horse-1", inviteOnly: true });
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["horse-1"]));
		vi.stubGlobal("fetch", routeFetch());

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);

		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["1"]);
	});

	it("proceeds normally when the space is not a horse space at all", async () => {
		mockHorseFindFirst.mockResolvedValue(null);
		vi.stubGlobal("fetch", routeFetch());

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "10" },
			ctx,
		);

		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["2"]);
		expect(mockGetFollowedHorseIds).not.toHaveBeenCalled();
	});

	it("returns fail() (not a thrown error) when the horse lookup rejects — fails closed, never widens access", async () => {
		mockHorseFindFirst.mockRejectedValue(new Error("db down"));
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);

		expect(res).toMatchObject({ ok: false, items: [], hasNextPage: false });
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it("returns fail() (not a thrown error) when the follow lookup rejects for an invite-only space — fails closed, never widens access", async () => {
		mockHorseFindFirst.mockResolvedValue({ id: "horse-1", inviteOnly: true });
		mockGetFollowedHorseIds.mockRejectedValue(new Error("db down"));
		const fetchSpy = routeFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15, spaceId: "9" },
			ctx,
		);

		expect(res).toMatchObject({ ok: false, items: [], hasNextPage: false });
		expect(fetchSpy).not.toHaveBeenCalled();
	});
});

describe("getMemberFeed (S11-01 insideTrack exclusion — merged path)", () => {
	// space_it is the configured Inside Track space (its own surface, getInsideTrack);
	// space_other is an ordinary discussion space. Neither is a horse space.
	const IT_SPACES = [
		{ id: "space_it", name: "Inside Track", slug: "inside-track", space_type: "basic" },
		{ id: "space_other", name: "Other", slug: "other", space_type: "basic" },
	];
	const IT_POSTS: Record<string, { records: Array<Record<string, unknown>> }> = {
		space_it: {
			records: [
				{
					id: 100,
					name: "Lesson",
					body: { html: "<p>lesson</p>" },
					body_plain_text: "lesson",
					created_at: "2026-07-01T10:00:00Z",
				},
			],
		},
		space_other: {
			records: [
				{
					id: 101,
					name: "Chat post",
					body: { html: "<p>chat</p>" },
					body_plain_text: "chat",
					created_at: "2026-07-01T09:00:00Z",
				},
			],
		},
	};

	function routeInsideTrackFetch() {
		return vi.fn(async (url) => {
			const u = String(url);
			if (u.includes("/spaces?")) {
				return { ok: true, status: 200, json: async () => ({ records: IT_SPACES }) };
			}
			const m = u.match(/\/spaces\/([^/]+)\/posts/);
			if (m) {
				return {
					ok: true,
					status: 200,
					json: async () => IT_POSTS[decodeURIComponent(m[1])] ?? { records: [] },
				};
			}
			return { ok: false, status: 404, json: async () => ({}) };
		});
	}

	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		mockParseOrgMetadata.mockReturnValue({
			circle: {
				communityDomain: "community.rionna.com",
				insideTrack: { spaceId: "space_it" },
			},
		});
	});

	it("excludes the configured insideTrack space from the merged feed", async () => {
		const fetchSpy = routeInsideTrackFetch();
		vi.stubGlobal("fetch", fetchSpy);

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);

		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["101"]); // space_it's post never appears
		const fetchedUrls = fetchSpy.mock.calls.map((c) => String(c[0]));
		expect(fetchedUrls.some((u) => u.includes("/spaces/space_it/posts"))).toBe(false);
	});

	it("does not affect the merged feed when no insideTrack space is configured", async () => {
		mockParseOrgMetadata.mockReturnValue({
			circle: { communityDomain: "community.rionna.com" },
		});
		vi.stubGlobal("fetch", routeInsideTrackFetch());

		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);

		expect(res.ok).toBe(true);
		expect(res.items.map((i) => i.id).sort()).toEqual(["100", "101"]);
	});
});

describe("getMemberFeed (total per-space failure — Kimi M1)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		clearMemberFeedCache();
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
	});

	const failingPostsFetch = () =>
		vi.fn(async (url) => {
			const u = String(url);
			if (u.includes("/spaces?")) {
				return { ok: true, status: 200, json: async () => ({ records: SPACES }) };
			}
			if (/\/spaces\/\d+\/posts/.test(u)) {
				return { ok: false, status: 429, json: async () => ({}) };
			}
			return { ok: false, status: 404, json: async () => ({}) };
		});

	it("returns ok:false (not a cached empty success) when every space fetch fails", async () => {
		vi.stubGlobal("fetch", failingPostsFetch());
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res).toMatchObject({ ok: false, items: [], hasNextPage: false });
	});

	it("does not cache the failure — the next call retries Circle", async () => {
		const fetchSpy = failingPostsFetch();
		vi.stubGlobal("fetch", fetchSpy);
		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		const afterFirst = fetchSpy.mock.calls.length;
		await call(getMemberFeed, { organizationId: ORG_ID, page: 1, perPage: 15 }, ctx);
		expect(fetchSpy.mock.calls.length).toBeGreaterThan(afterFirst);
	});

	it("still returns an ok empty feed when spaces genuinely have no posts", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async (url) => {
				const u = String(url);
				if (u.includes("/spaces?")) {
					return { ok: true, status: 200, json: async () => ({ records: SPACES }) };
				}
				return { ok: true, status: 200, json: async () => ({ records: [] }) };
			}),
		);
		const res = await call(
			getMemberFeed,
			{ organizationId: ORG_ID, page: 1, perPage: 15 },
			ctx,
		);
		expect(res).toMatchObject({ ok: true, items: [] });
	});
});

describe("getMemberFeed (S18-04 Wellbeing category)", () => {
	const input = {
		organizationId: ORG_ID,
		page: 1,
		perPage: 2,
		filterCategory: "wellbeing",
	} as const;
	const row = (postId: string, spaceId: string) => ({
		circlePostId: postId,
		circleSpaceId: spaceId,
	});
	// Single-post Circle responses by post id; missing ids 404, "boom" ids 500.
	const SINGLE: Record<string, Record<string, unknown>> = {
		"77": { id: 77, name: "Old tagged", created_at: "2025-01-01T08:00:00Z" },
		"78": { id: 78, name: "Other tagged", created_at: "2025-02-01T08:00:00Z" },
	};
	const stubCircle = (failIds: string[] = []) => {
		const fetchMock = vi.fn(async (url) => {
			const u = String(url);
			if (u.includes("/spaces?")) {
				return { ok: true, status: 200, json: async () => ({ records: SPACES }) };
			}
			const m = u.match(/\/spaces\/(\d+)\/posts\/(\d+)/);
			if (m) {
				if (failIds.includes(m[2]))
					return { ok: false, status: 500, json: async () => ({}) };
				const post = SINGLE[m[2]];
				return post
					? { ok: true, status: 200, json: async () => post }
					: { ok: false, status: 404, json: async () => ({}) };
			}
			return { ok: false, status: 404, json: async () => ({}) };
		});
		vi.stubGlobal("fetch", fetchMock);
		return fetchMock;
	};
	beforeEach(() => {
		vi.clearAllMocks();
		clearMemberFeedCache();
		mockGetVisiblePolls.mockResolvedValue([]);
		mockBuildPollCards.mockResolvedValue([]);
		mockGetStoryFeedItems.mockResolvedValue([]);
		mockHorseFindFirst.mockResolvedValue(null);
		mockGetSession.mockResolvedValue({ user: USER, session: SESSION });
		mockOrgFindUnique.mockResolvedValue({ id: ORG_ID, slug: "rionna", metadata: null });
		mockMemberFindFirst.mockResolvedValue({ circleMemberId: "82236270" });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "jwt" } });
		mockHorseFindMany.mockResolvedValue([]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set());
		mockMemberPostFindMany.mockResolvedValue([]);
	});

	it("shows an old tagged post that is outside any recent buffer, one Circle call per post", async () => {
		mockMemberPostFindMany.mockResolvedValue([row("77", "10")]);
		const fetchMock = stubCircle();
		const res = await call(getMemberFeed, input, ctx);
		expect(res.items.map((i) => i.id)).toEqual(["77"]);
		expect(res.items[0]).toMatchObject({ spaceId: "10", title: "Old tagged" });
		// 1 spaces call + 1 post call; no per-space post lists.
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(mockMemberPostFindMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					organizationId: ORG_ID,
					updateType: "wellbeing",
					status: "published",
					circlePostId: { not: null },
					circleSpaceId: { in: ["9", "10"] },
				}),
				orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
				skip: 0,
				take: 3,
			}),
		);
	});

	it("pages with skip/take and reports hasNextPage from the extra row", async () => {
		mockMemberPostFindMany.mockResolvedValue([
			row("77", "10"),
			row("78", "10"),
			row("79", "10"),
		]);
		stubCircle();
		const res = await call(getMemberFeed, { ...input, page: 2 }, ctx);
		expect(res.hasNextPage).toBe(true);
		expect(res.items.map((i) => i.id)).toEqual(["77", "78"]);
		expect(mockMemberPostFindMany).toHaveBeenCalledWith(
			expect.objectContaining({ skip: 2, take: 3 }),
		);
	});

	it("does not clear hasNextPage when a deleted (404) post is dropped from a full page", async () => {
		mockMemberPostFindMany.mockResolvedValue([
			row("77", "10"),
			row("404", "10"),
			row("79", "10"),
		]);
		stubCircle();
		const res = await call(getMemberFeed, input, ctx);
		expect(res.items.map((i) => i.id)).toEqual(["77"]);
		expect(res.hasNextPage).toBe(true);
	});

	it("never queries spaces the member cannot see (unfollowed invite-only or open horse)", async () => {
		mockHorseFindMany.mockResolvedValue([
			{ id: "horse-1", circleSpaceId: "9", inviteOnly: true },
		]);
		stubCircle();
		await call(getMemberFeed, input, ctx);
		expect(mockMemberPostFindMany.mock.calls[0][0].where.circleSpaceId).toEqual({ in: ["10"] });

		mockHorseFindMany.mockResolvedValue([
			{ id: "horse-1", circleSpaceId: "9", inviteOnly: false },
		]);
		await call(getMemberFeed, input, ctx);
		expect(mockMemberPostFindMany.mock.calls[1][0].where.circleSpaceId).toEqual({ in: ["10"] });
	});

	it("includes a followed invite-only space, and filterSpaceIds only narrows", async () => {
		mockHorseFindMany.mockResolvedValue([
			{ id: "horse-1", circleSpaceId: "9", inviteOnly: true },
		]);
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["horse-1"]));
		stubCircle();
		await call(getMemberFeed, input, ctx);
		expect(mockMemberPostFindMany.mock.calls[0][0].where.circleSpaceId).toEqual({
			in: ["9", "10"],
		});
		await call(getMemberFeed, { ...input, filterSpaceIds: ["10", "555"] }, ctx);
		expect(mockMemberPostFindMany.mock.calls[1][0].where.circleSpaceId).toEqual({ in: ["10"] });
	});

	it("returns nothing for filterKind (polls and stories are never tagged posts)", async () => {
		stubCircle();
		const res = await call(getMemberFeed, { ...input, filterKind: "poll" }, ctx);
		expect(res).toMatchObject({ ok: true, items: [], hasNextPage: false });
		expect(mockMemberPostFindMany).not.toHaveBeenCalled();
	});

	it("fails closed when the tag query throws", async () => {
		mockMemberPostFindMany.mockRejectedValue(new Error("db down"));
		stubCircle();
		const res = await call(getMemberFeed, input, ctx);
		expect(res).toMatchObject({ ok: false, items: [] });
	});

	it("fails when every Circle fetch on a non-empty page fails, but not when only some do", async () => {
		mockMemberPostFindMany.mockResolvedValue([row("77", "10"), row("78", "10")]);
		stubCircle(["77", "78"]);
		expect(await call(getMemberFeed, input, ctx)).toMatchObject({ ok: false, items: [] });
		stubCircle(["77"]);
		const partial = await call(getMemberFeed, input, ctx);
		expect(partial.ok).toBe(true);
		expect(partial.items.map((i) => i.id)).toEqual(["78"]);
	});

	it("does not read the merged buffer", async () => {
		writeMemberFeedBuffer("u1", ORG_ID, [
			{ id: "buf", spaceId: "10", kind: "post", title: "Buffered" } as MemberFeedItem,
		]);
		mockMemberPostFindMany.mockResolvedValue([row("77", "10")]);
		stubCircle();
		const res = await call(getMemberFeed, input, ctx);
		expect(res.items.map((i) => i.id)).toEqual(["77"]); // not the buffered item
	});

	it("leaves the normal feed untouched (no tag query)", async () => {
		vi.stubGlobal("fetch", routeFetch());
		const res = await call(getMemberFeed, { organizationId: ORG_ID }, ctx);
		expect(res.items.map((i) => i.id)).toEqual(["2", "1"]);
		expect(mockMemberPostFindMany).not.toHaveBeenCalled();
	});
});
