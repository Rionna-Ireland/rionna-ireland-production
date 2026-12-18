import { call } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetSession, mockGetPublishedHorseById, mockGetFollowedHorseIds } = vi.hoisted(() => ({
	mockGetSession: vi.fn(),
	mockGetPublishedHorseById: vi.fn(),
	mockGetFollowedHorseIds: vi.fn(),
}));

const mockPaidMember = vi.hoisted(() =>
	vi.fn(async (): Promise<{ id: string } | null> => ({ id: "m-1" })),
);
vi.mock("@repo/auth", () => ({ auth: { api: { getSession: mockGetSession } } }));

vi.mock("@repo/database", () => ({
	// memberProcedure gate (W-04): the caller is a paying member.
	db: { member: { findFirst: mockPaidMember } },
	getPublishedHorseById: mockGetPublishedHorseById,
}));

vi.mock("../../lib/horse-follows", () => ({
	getFollowedHorseIds: mockGetFollowedHorseIds,
}));

import { getPublishedHorse } from "../get-published-horse";

const MEMBER = { id: "user-1", role: "member" };
const SESSION = { id: "s1", activeOrganizationId: "org-1" };
const ctx = { context: { headers: new Headers() } };

beforeEach(() => {
	vi.clearAllMocks();
	mockGetSession.mockResolvedValue({ user: MEMBER, session: SESSION });
});

describe("getPublishedHorse (S9-05 invite-only gating)", () => {
	it("refuses a free signup with membership_inactive (W-04)", async () => {
		mockPaidMember.mockResolvedValueOnce(null);
		await expect(call(getPublishedHorse, { horseId: "h-1" }, ctx)).rejects.toMatchObject({
			code: "FORBIDDEN",
			data: { reason: "membership_inactive" },
		});
		expect(mockGetPublishedHorseById).not.toHaveBeenCalled();
	});

	it("returns an open horse regardless of follow state", async () => {
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: false,
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set());

		const res = await call(getPublishedHorse, { horseId: "h-1" }, ctx);

		expect(res).toMatchObject({ id: "h-1", isFollowing: false });
	});

	it("returns an invite-only horse the caller follows", async () => {
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: true,
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["h-1"]));

		const res = await call(getPublishedHorse, { horseId: "h-1" }, ctx);

		expect(res).toMatchObject({ id: "h-1", isFollowing: true });
	});

	it("throws NOT_FOUND for an invite-only horse the caller does not follow", async () => {
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: true,
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set());

		await expect(call(getPublishedHorse, { horseId: "h-1" }, ctx)).rejects.toThrow();
	});

	it("throws an identical NOT_FOUND for a genuinely nonexistent horse", async () => {
		mockGetPublishedHorseById.mockResolvedValue(null);

		let inaccessibleErr: unknown;
		let nonexistentErr: unknown;
		try {
			mockGetPublishedHorseById.mockResolvedValue({
				id: "h-1",
				organizationId: "org-1",
				inviteOnly: true,
			});
			mockGetFollowedHorseIds.mockResolvedValue(new Set());
			await call(getPublishedHorse, { horseId: "h-1" }, ctx);
		} catch (e) {
			inaccessibleErr = e;
		}
		try {
			mockGetPublishedHorseById.mockResolvedValue(null);
			await call(getPublishedHorse, { horseId: "h-nonexistent" }, ctx);
		} catch (e) {
			nonexistentErr = e;
		}
		expect(inaccessibleErr).toBeInstanceOf(Error);
		expect(nonexistentErr).toBeInstanceOf(Error);
		expect((inaccessibleErr as { code?: string }).code).toBe(
			(nonexistentErr as { code?: string }).code,
		);
		expect((inaccessibleErr as Error).message).toBe((nonexistentErr as Error).message);
	});

	it("fetches the followed set exactly once — shared by the access check and isFollowing", async () => {
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: true,
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set(["h-1"]));

		await call(getPublishedHorse, { horseId: "h-1" }, ctx);

		expect(mockGetFollowedHorseIds).toHaveBeenCalledTimes(1);
	});

	it("S13-10: adds ageYears + profileLine and a null wellbeing when absent", async () => {
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: false,
			colour: "Bay",
			sex: "FILLY",
			foaledOn: new Date("2023-02-21T00:00:00Z"),
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set());

		const res = await call(getPublishedHorse, { horseId: "h-1" }, ctx);

		expect(res.profileLine).toMatch(/^Bay filly, \d+ years old$/);
		expect(res.ageYears).toBe(new Date().getUTCFullYear() - 2023);
		expect(res.wellbeing).toBeNull();
	});

	it("S13-10: returns the wellbeing row when present", async () => {
		const wellbeing = {
			vetCheckStatus: "ALL_CLEAR",
			vetCheckedAt: null,
			trainingLoad: "LIGHT",
			retirementPlan: "Retire to stud",
			updatedAt: new Date(),
		};
		mockGetPublishedHorseById.mockResolvedValue({
			id: "h-1",
			organizationId: "org-1",
			inviteOnly: false,
			wellbeing,
		});
		mockGetFollowedHorseIds.mockResolvedValue(new Set());

		const res = await call(getPublishedHorse, { horseId: "h-1" }, ctx);
		expect(res.wellbeing).toEqual(wellbeing);
	});
});
