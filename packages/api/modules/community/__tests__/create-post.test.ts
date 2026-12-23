import { call } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
	mockGetSession,
	mockOrgFindUnique,
	mockMemberFindFirst,
	mockUserFindUnique,
	mockCheckRateLimit,
	mockCreateCommunityPost,
	mockCreateModerationFlag,
	mockGetMemberToken,
	mockCreatePost,
	mockAddSpaceMember,
	mockInvalidateMemberSpacesCache,
	mockSerializeNovelDocToCircle,
	mockGetMemberSpacesCached,
	mockFetchMemberSpaces,
	mockWriteMemberSpacesCache,
	mockInvalidateMemberFeedCache,
	mockFetchImageBytes,
	mockOnMemberPostCreated,
	mockScreenAuto,
	mockRecordAutoBlock,
} = vi.hoisted(() => ({
	mockGetSession: vi.fn(),
	mockOrgFindUnique: vi.fn(),
	mockMemberFindFirst: vi.fn(),
	mockUserFindUnique: vi.fn(),
	mockCheckRateLimit: vi.fn(),
	mockCreateCommunityPost: vi.fn(),
	mockCreateModerationFlag: vi.fn(),
	mockGetMemberToken: vi.fn(),
	mockCreatePost: vi.fn(),
	mockAddSpaceMember: vi.fn(),
	mockInvalidateMemberSpacesCache: vi.fn(),
	mockSerializeNovelDocToCircle: vi.fn(),
	mockGetMemberSpacesCached: vi.fn(),
	mockFetchMemberSpaces: vi.fn(),
	mockWriteMemberSpacesCache: vi.fn(),
	mockInvalidateMemberFeedCache: vi.fn(),
	mockFetchImageBytes: vi.fn(),
	mockOnMemberPostCreated: vi.fn(),
	mockScreenAuto: vi.fn(),
	mockRecordAutoBlock: vi.fn(),
}));

vi.mock("@repo/auth", () => ({ auth: { api: { getSession: mockGetSession } } }));
// Mock @repo/database wholesale (no importActual) — the real module needs DATABASE_URL.
vi.mock("@repo/database", () => ({
	db: {
		organization: { findUnique: mockOrgFindUnique },
		member: { findFirst: mockMemberFindFirst },
		user: { findUnique: mockUserFindUnique },
	},
	parseOrgMetadata: (raw: string | null) => (raw ? JSON.parse(raw) : {}),
	createCommunityPost: mockCreateCommunityPost,
	createModerationFlag: mockCreateModerationFlag,
}));
vi.mock("@repo/payments/lib/circle", () => ({
	createCircleService: () => ({ getMemberToken: mockGetMemberToken, createPost: mockCreatePost, addSpaceMember: mockAddSpaceMember }),
	serializeNovelDocToCircle: mockSerializeNovelDocToCircle,
}));
vi.mock("../lib/member-spaces", () => ({
	getMemberSpacesCached: mockGetMemberSpacesCached,
	fetchMemberSpaces: mockFetchMemberSpaces,
	writeMemberSpacesCache: mockWriteMemberSpacesCache,
	invalidateMemberSpacesCache: mockInvalidateMemberSpacesCache,
}));
vi.mock("../../circle/lib/member-feed-cache", () => ({
	invalidateMemberFeedCache: mockInvalidateMemberFeedCache,
}));
vi.mock("../../member-posts/lib/fetch-image-bytes", () => ({
	fetchImageBytes: mockFetchImageBytes,
}));
vi.mock("../../inbox/activity-hooks", () => ({
	onMemberPostCreated: mockOnMemberPostCreated,
}));
vi.mock("@repo/utils/lib/rate-limit", () => ({ checkRateLimit: mockCheckRateLimit }));
vi.mock("@repo/logs", () => ({
	logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), log: vi.fn() },
}));
vi.mock("../../moderation/screen-auto", () => ({ screenAuto: mockScreenAuto }));
vi.mock("../../moderation/record-auto-block", () => ({ recordAutoBlock: mockRecordAutoBlock }));
vi.mock("../../moderation/escalate-member", () => ({ maybeEscalateMember: vi.fn() }));

import { signMediaToken } from "../lib/media-token";
import { createPost } from "../procedures/create-post";

const rateCounters = new Map<string, number>();

const USER = { id: "u1", role: "user", name: "Jane" };
const ctx = { context: { headers: new Headers() } };

const SPACE_ID = "2825328";

const METADATA = JSON.stringify({
	circle: { spaces: { [SPACE_ID]: { memberPosting: true } } },
});

const SPACES = [
	{
		id: SPACE_ID,
		name: "Inside Track",
		emoji: "🏇",
		canCreatePost: true,
		isMember: true,
		isPrivate: false,
		spaceGroupId: null,
		isPostDisabled: false,
		spaceType: "basic",
	},
];

const IMG = {
	signedId: "sid1",
	cdnUrl: "https://cdn/x.jpg",
	contentType: "image/jpeg",
	kind: "image" as const,
	memberId: "m1",
	orgId: "org1",
};

const baseInput = {
	organizationId: "org1",
	spaceId: SPACE_ID,
	title: "Great day at the track",
	body: "Had a wonderful time watching the horses run today.",
};

beforeEach(() => {
	process.env.BETTER_AUTH_SECRET = "test-secret";
	vi.clearAllMocks();
	mockGetSession.mockResolvedValue({ session: { id: "s1" }, user: USER });
	mockOrgFindUnique.mockResolvedValue({ id: "org1", slug: "org-slug", metadata: METADATA });
	mockMemberFindFirst.mockResolvedValue({ id: "m1", circleMemberId: "cm1" });
	mockUserFindUnique.mockResolvedValue({ email: "jane@x.ie" });
	mockGetMemberSpacesCached.mockReturnValue(SPACES);
	rateCounters.clear();
	// An atomic counter per limiter key, like the Upstash sliding window.
	mockCheckRateLimit.mockImplementation(
		async (o: { prefix: string; key: string; limit: number; windowSeconds: number }) => {
			const k = `${o.prefix}|${o.windowSeconds}|${o.key}`;
			const used = (rateCounters.get(k) ?? 0) + 1;
			rateCounters.set(k, used);
			return { ok: used <= o.limit };
		},
	);
	mockSerializeNovelDocToCircle.mockResolvedValue({
		ok: true,
		tiptapBody: { body: { type: "doc", content: [] } },
		attachments: [],
	});
	mockCreatePost.mockResolvedValue({ ok: true, data: { circlePostId: "cp1", status: "published" } });
	mockCreateCommunityPost.mockResolvedValue({ id: "row1" });
	mockOnMemberPostCreated.mockResolvedValue(undefined);
	mockScreenAuto.mockResolvedValue({ allowed: true });
	mockRecordAutoBlock.mockResolvedValue(undefined);
});

describe("community.createPost", () => {
	it("returns not_allowed when the space isn't in the org allow-list", async () => {
		mockOrgFindUnique.mockResolvedValue({
			id: "org1",
			slug: "org-slug",
			metadata: JSON.stringify({ circle: { spaces: {} } }),
		});
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "not_allowed" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("returns not_allowed when allowed but canCreatePost is false", async () => {
		mockGetMemberSpacesCached.mockReturnValue([{ ...SPACES[0], canCreatePost: false }]);
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "not_allowed" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("joins a public space the member hasn't joined (Circle reports it post-disabled for non-members), re-checks, then posts", async () => {
		mockGetMemberSpacesCached.mockReturnValue([
			{ ...SPACES[0], canCreatePost: false, isMember: false, isPostDisabled: true },
		]);
		mockAddSpaceMember.mockResolvedValue({ ok: true, data: { spaceId: SPACE_ID, email: "jane@x.ie" } });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "tok" } });
		mockFetchMemberSpaces.mockResolvedValue([{ ...SPACES[0], canCreatePost: true, isMember: true }]);
		const result = await call(createPost, baseInput, ctx);
		expect(mockAddSpaceMember).toHaveBeenCalledWith({ spaceId: SPACE_ID, email: "jane@x.ie" });
		expect(mockInvalidateMemberSpacesCache).toHaveBeenCalledWith("u1", "org1");
		expect(mockWriteMemberSpacesCache).toHaveBeenCalled();
		expect(mockCreatePost).toHaveBeenCalledTimes(1);
		expect(result).toMatchObject({ ok: true });
	});

	it("returns not_allowed when the space still forbids member posts after joining", async () => {
		mockGetMemberSpacesCached.mockReturnValue([
			{ ...SPACES[0], canCreatePost: false, isMember: false, isPostDisabled: true },
		]);
		mockAddSpaceMember.mockResolvedValue({ ok: true, data: { spaceId: SPACE_ID, email: "jane@x.ie" } });
		mockGetMemberToken.mockResolvedValue({ ok: true, data: { accessToken: "tok" } });
		mockFetchMemberSpaces.mockResolvedValue([{ ...SPACES[0], canCreatePost: false, isMember: true, isPostDisabled: true }]);
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "not_allowed" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("returns circle_failed when the self-join fails, without posting", async () => {
		mockGetMemberSpacesCached.mockReturnValue([{ ...SPACES[0], canCreatePost: false, isMember: false }]);
		mockAddSpaceMember.mockResolvedValue({ ok: false, reason: "forbidden", retriable: false });
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "circle_failed" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("never joins a private space the member isn't in", async () => {
		mockGetMemberSpacesCached.mockReturnValue([
			{ ...SPACES[0], canCreatePost: false, isMember: false, isPrivate: true },
		]);
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "not_allowed" });
		expect(mockAddSpaceMember).not.toHaveBeenCalled();
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("does not join when the post is blocked by the word gate", async () => {
		mockGetMemberSpacesCached.mockReturnValue([{ ...SPACES[0], canCreatePost: false, isMember: false }]);
		const result = await call(createPost, { ...baseInput, title: "what a cunt" }, ctx);
		expect(result).toEqual({ ok: false, reason: "blocked" });
		expect(mockAddSpaceMember).not.toHaveBeenCalled();
	});

	it("returns not_allowed for a forged or other-member media token", async () => {
		const other = signMediaToken({ ...IMG, memberId: "other-member" });
		for (const mediaToken of ["garbage", other]) {
			const result = await call(createPost, { ...baseInput, media: [{ mediaToken }] }, ctx);
			expect(result).toEqual({ ok: false, reason: "not_allowed" });
		}
		expect(mockCreatePost).not.toHaveBeenCalled();
		expect(mockSerializeNovelDocToCircle).not.toHaveBeenCalled();
		expect(mockCreateModerationFlag).not.toHaveBeenCalled();
	});

	it("returns not_allowed for more than 6 images or 2 videos, before any Circle write", async () => {
		const img = { mediaToken: signMediaToken(IMG) };
		const vid = { mediaToken: signMediaToken({ ...IMG, kind: "video", contentType: "video/mp4" }) };
		for (const media of [Array(7).fill(img), [vid, vid]]) {
			const result = await call(createPost, { ...baseInput, media }, ctx);
			expect(result).toEqual({ ok: false, reason: "not_allowed" });
		}
		expect(mockSerializeNovelDocToCircle).not.toHaveBeenCalled();
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("builds the doc from verified media and sets hasImage", async () => {
		const media = [
			{ mediaToken: signMediaToken(IMG) },
			{ mediaToken: signMediaToken({ ...IMG, signedId: "sid2", kind: "video", contentType: "video/mp4" }) },
		];
		const result = await call(createPost, { ...baseInput, media }, ctx);
		expect(result.ok).toBe(true);
		const doc = mockSerializeNovelDocToCircle.mock.calls[0]?.[0];
		expect(doc.content.slice(-2).map((n: { type: string }) => n.type)).toEqual(["image", "embed"]);
		expect(mockCreateCommunityPost).toHaveBeenCalledWith(expect.objectContaining({ hasImage: true }));
	});

	it("returns blocked and records the flag when the title has a blocked word", async () => {
		const result = await call(
			createPost,
			{ ...baseInput, title: "fuck this is great", body: "This is a totally fine post body." },
			ctx,
		);
		expect(result).toEqual({ ok: false, reason: "blocked" });
		expect(mockCreatePost).not.toHaveBeenCalled();
		expect(mockCreateModerationFlag).toHaveBeenCalledWith(
			expect.objectContaining({ source: "blocked", surface: "post" }),
		);
	});

	it("blocks when auto-moderation trips, records it, and never joins, rate-limits or posts", async () => {
		mockScreenAuto.mockResolvedValue({ allowed: false, categories: ["hate"], scores: { hate: 0.97 } });
		mockGetMemberSpacesCached.mockReturnValue([
			{ ...SPACES[0], canCreatePost: false, isMember: false, isPostDisabled: true },
		]);

		const result = await call(createPost, baseInput, ctx);

		expect(result).toEqual({ ok: false, reason: "blocked" });
		expect(mockScreenAuto).toHaveBeenCalledWith(`${baseInput.title}\n${baseInput.body}`, {
			organizationId: "org1",
			memberId: "m1",
			surface: "post",
		});
		expect(mockRecordAutoBlock).toHaveBeenCalledWith({
			organizationId: "org1",
			memberId: "m1",
			surface: "post",
			text: `${baseInput.title}\n${baseInput.body}`,
			categories: ["hate"],
			scores: { hate: 0.97 },
			targetSpaceId: SPACE_ID,
		});
		expect(mockAddSpaceMember).not.toHaveBeenCalled();
		expect(mockCheckRateLimit).not.toHaveBeenCalled();
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("skips auto-moderation when features.autoModeration is false", async () => {
		mockOrgFindUnique.mockResolvedValue({
			id: "org1",
			slug: "org-slug",
			metadata: JSON.stringify({ circle: { spaces: { [SPACE_ID]: { memberPosting: true } } }, features: { autoModeration: false } }),
		});
		const result = await call(createPost, baseInput, ctx);
		expect(mockScreenAuto).not.toHaveBeenCalled();
		expect(result).toMatchObject({ ok: true });
	});

	it("does not call auto-moderation when the word gate already blocked", async () => {
		const result = await call(createPost, { ...baseInput, title: "fuck this" }, ctx);
		expect(result).toEqual({ ok: false, reason: "blocked" });
		expect(mockScreenAuto).not.toHaveBeenCalled();
	});

	it("returns rate_limited at 5 posts in the last hour", async () => {
		for (let i = 0; i < 5; i++) {
			expect(await call(createPost, baseInput, ctx)).toMatchObject({ ok: true });
		}
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "rate_limited" });
		expect(mockCreatePost).toHaveBeenCalledTimes(5);
	});

	it("returns rate_limited at 20 posts in the last day", async () => {
		rateCounters.set("rl:community:post:day|86400|m1", 20);
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "rate_limited" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("an hour-limited attempt does not spend the daily budget", async () => {
		rateCounters.set("rl:community:post:hour|3600|m1", 5);
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "rate_limited" });
		expect(mockCheckRateLimit).toHaveBeenCalledTimes(1);
		expect(rateCounters.has("rl:community:post:day|86400|m1")).toBe(false);
	});

	it("W-17: two parallel posts at the cap: exactly one succeeds", async () => {
		rateCounters.set("rl:community:post:hour|3600|m1", 4);
		mockCreatePost.mockImplementation(async () => {
			await new Promise((resolve) => setTimeout(resolve, 5));
			return { ok: true, data: { circlePostId: "cp1", status: "published" } };
		});

		const results = await Promise.all([
			call(createPost, baseInput, ctx),
			call(createPost, baseInput, ctx),
		]);

		expect(results.filter((r) => r.ok)).toHaveLength(1);
		expect(results).toContainEqual({ ok: false, reason: "rate_limited" });
		expect(mockCreatePost).toHaveBeenCalledTimes(1);
	});

	it("happy path: creates the Circle post, the CommunityPost row, and invalidates the feed cache", async () => {
		const result = await call(createPost, baseInput, ctx);

		expect(mockCreatePost).toHaveBeenCalledWith(
			expect.objectContaining({
				spaceId: SPACE_ID,
				name: baseInput.title,
				authorEmail: "jane@x.ie",
				tiptapBody: { body: { type: "doc", content: [] } },
				attachments: [],
				idempotencyKey: expect.any(String),
			}),
		);
		expect(mockCreateCommunityPost).toHaveBeenCalled();
		expect(mockInvalidateMemberFeedCache).toHaveBeenCalledWith("u1", "org1");
		expect(result).toEqual({ ok: true, post: { circlePostId: "cp1", spaceId: SPACE_ID } });
		expect(mockOnMemberPostCreated).toHaveBeenCalledWith({
			organizationId: "org1",
			circleSpaceId: SPACE_ID,
			circlePostId: "cp1",
			author: { userId: "u1", name: "Jane" },
		});
	});

	it("does not fire the post-created hook on any failure path", async () => {
		mockCreatePost.mockResolvedValue({ ok: false, reason: "server_error", retriable: true });
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "circle_failed" });
		expect(mockOnMemberPostCreated).not.toHaveBeenCalled();
	});

	it("leaves the result unchanged when the post-created hook rejects", async () => {
		mockOnMemberPostCreated.mockRejectedValue(new Error("inbox down"));
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: true, post: { circlePostId: "cp1", spaceId: SPACE_ID } });
	});

	it("returns image_failed when serialization fails", async () => {
		mockSerializeNovelDocToCircle.mockResolvedValue({ ok: false, reason: "image_fetch_failed" });
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "image_failed" });
		expect(mockCreatePost).not.toHaveBeenCalled();
	});

	it("returns circle_failed when the Circle create-post call fails", async () => {
		mockCreatePost.mockResolvedValue({ ok: false, reason: "server_error", retriable: true });
		const result = await call(createPost, baseInput, ctx);
		expect(result).toEqual({ ok: false, reason: "circle_failed" });
		expect(mockCreateCommunityPost).not.toHaveBeenCalled();
	});

	it.each([
		[["image"], "", "Shared a photo"],
		[["image", "image", "image"], "", "Shared 3 photos"],
		[["video"], "", "Shared a video"],
		[["image", "video"], "", "Shared a photo and a video"],
		[["image"], "Lovely", "Lovely"],
	] as const)("posts %j with body %j and no title, named %j", async (kinds, body, name) => {
		const media = kinds.map((kind, i) => ({
			mediaToken: signMediaToken({ ...IMG, signedId: `sid${i}`, kind, contentType: kind === "image" ? "image/jpeg" : "video/mp4" }),
		}));
		const result = await call(createPost, { organizationId: "org1", spaceId: SPACE_ID, body, media }, ctx);
		expect(result).toMatchObject({ ok: true });
		expect(mockCreatePost).toHaveBeenCalledWith(expect.objectContaining({ name }));
	});

	it("rejects an empty title with a short body via zod", async () => {
		await expect(
			call(createPost, { ...baseInput, title: "", body: "short" }, ctx),
		).rejects.toBeTruthy();
		expect(mockCreatePost).not.toHaveBeenCalled();
	});
});
