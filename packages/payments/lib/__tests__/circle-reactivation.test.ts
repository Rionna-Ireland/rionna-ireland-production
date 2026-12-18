import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
	memberFindUnique: vi.fn(),
	memberUpdate: vi.fn(),
	userFindUnique: vi.fn(),
	followFindMany: vi.fn(),
	reactivate: vi.fn(),
	confirm: vi.fn(),
	sync: vi.fn(),
}));

vi.mock("@repo/database", () => ({
	db: {
		member: { findUnique: m.memberFindUnique, update: m.memberUpdate },
		user: { findUnique: m.userFindUnique },
		horseFollow: { findMany: m.followFindMany },
	},
	parseOrgMetadata: () => ({}),
	listAutoJoinSpaceIds: () => ["101", "102"],
}));
vi.mock("@repo/logs", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("../circle/index", () => ({
	createCircleService: () => ({
		reactivateMember: m.reactivate,
		confirmMemberProfile: m.confirm,
	}),
}));
vi.mock("../circle-space-membership", () => ({ syncCircleSpaceMembership: m.sync }));

import { reactivateCircleMember } from "../circle-provisioning";

const rejoin = () => reactivateCircleMember({ id: "m1", circleMemberId: "c1" }, "sub_2");

describe("reactivateCircleMember", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		m.memberFindUnique.mockResolvedValue({
			userId: "u1",
			organizationId: "org",
			organization: { slug: "rionna", metadata: "{}" },
		});
		m.userFindUnique.mockResolvedValue({ id: "u1", email: "u1@test.com", name: "User One" });
		m.followFindMany.mockResolvedValue([{ horseId: "h1" }, { horseId: "h2" }]);
		m.reactivate.mockResolvedValue({ ok: true, data: undefined });
		m.confirm.mockResolvedValue({ ok: true, data: undefined });
	});

	it("restores the member's spaces, profile and followed horses", async () => {
		await expect(rejoin()).resolves.toBe(true);

		expect(m.reactivate).toHaveBeenCalledWith(
			expect.objectContaining({ spaceIds: ["101", "102"] }),
		);
		expect(m.confirm).toHaveBeenCalledWith("c1", "User One");
		expect(m.memberUpdate).toHaveBeenCalledWith({
			where: { id: "m1" },
			data: { circleStatus: "active", circleProfileConfirmedAt: expect.any(Date) },
		});
		expect(m.sync.mock.calls.map(([p]) => [p.horseId, p.action])).toEqual([
			["h1", "join"],
			["h2", "join"],
		]);
	});

	it("is not marked active when the profile confirm fails, so reconciliation retries", async () => {
		m.confirm.mockResolvedValue({ ok: false, reason: "server_error", retriable: true });

		await expect(rejoin()).resolves.toBe(false);

		expect(m.memberUpdate).not.toHaveBeenCalled();
		expect(m.sync).not.toHaveBeenCalled();
	});
});
