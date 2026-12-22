import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockMemberFindMany } = vi.hoisted(() => ({ mockMemberFindMany: vi.fn() }));

vi.mock("@repo/database", () => ({
	db: {
		member: { findMany: mockMemberFindMany },
	},
}));
vi.mock("@repo/logs", () => ({
	logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), log: vi.fn() },
}));

import { enrichPosts, loadAuthorRoles } from "../lib/author-identity";

beforeEach(() => {
	vi.clearAllMocks();
	mockMemberFindMany.mockResolvedValue([]);
});

describe("loadAuthorRoles", () => {
	it("maps staff for owner/admin, none for members, in one batched query", async () => {
		mockMemberFindMany.mockResolvedValue([
			{ circleMemberId: "c1", userId: "u1", role: "member" },
			{ circleMemberId: "c2", userId: "u2", role: "admin" },
			{ circleMemberId: "c3", userId: "u3", role: "owner" },
			{ circleMemberId: "c4", userId: "u4", role: "member" },
		]);
		const roles = await loadAuthorRoles("org1", ["c1", "c2", "c3", "c4", "c1", null]);
		expect(Object.fromEntries(roles)).toEqual({ c2: "staff", c3: "staff" });
		expect(mockMemberFindMany).toHaveBeenCalledTimes(1);
	});

	it("treats Member.role=member + User.role=admin/platformAdmin as staff", async () => {
		mockMemberFindMany.mockResolvedValue([
			{ circleMemberId: "c1", userId: "u1", role: "member", user: { role: "admin" } },
			{ circleMemberId: "c2", userId: "u2", role: "member", user: { role: "platformAdmin" } },
			{ circleMemberId: "c4", userId: "u4", role: "member", user: { role: null } },
		]);
		const roles = await loadAuthorRoles("org1", ["c1", "c2", "c4"]);
		expect(Object.fromEntries(roles)).toEqual({ c1: "staff", c2: "staff" });
	});

	it("skips the DB entirely with no ids and fails open on errors", async () => {
		expect((await loadAuthorRoles("org1", [null])).size).toBe(0);
		expect(mockMemberFindMany).not.toHaveBeenCalled();
		mockMemberFindMany.mockRejectedValue(new Error("boom"));
		expect((await loadAuthorRoles("org1", ["c1"])).size).toBe(0);
	});
});

describe("enrichPosts", () => {
	interface TestPost {
		id: string;
		kind: string;
		spaceId: string | null;
		authorName: string | null;
		authorAvatarUrl: string | null;
		authorCircleMemberId: string | null;
		isAnnouncement?: boolean;
		authorRole?: "staff" | null;
	}
	const post = (over: Partial<TestPost>): TestPost => ({
		id: "p1",
		kind: "post",
		spaceId: "s1",
		authorName: "Real Admin",
		authorAvatarUrl: null,
		authorCircleMemberId: "c2",
		...over,
	});

	it("flags announcements by communitySpaceId and sets staff role", async () => {
		mockMemberFindMany.mockResolvedValue([{ circleMemberId: "c2", userId: "u2", role: "admin" }]);
		const [a, b] = await enrichPosts("org1", [post({}), post({ id: "p2", spaceId: "s9" })], {
			announcementSpaceId: 1,
		});
		expect(a).toMatchObject({ isAnnouncement: false, authorRole: "staff" });
		const [c] = await enrichPosts("org1", [post({ spaceId: "7" })], { announcementSpaceId: 7 });
		expect(c?.isAnnouncement).toBe(true);
		expect(b?.isAnnouncement).toBe(false);
	});

	it("leaves poll and story rows untouched", async () => {
		const poll = { id: "x", kind: "poll", spaceId: null, authorName: null };
		const [out] = await enrichPosts("org1", [poll], {});
		expect(out).toBe(poll);
	});
});
