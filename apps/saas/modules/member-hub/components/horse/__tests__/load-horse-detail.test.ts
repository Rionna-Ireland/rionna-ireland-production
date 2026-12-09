import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMock, updatesMock, enabledMock } = vi.hoisted(() => ({
	findMock: vi.fn(),
	updatesMock: vi.fn(),
	enabledMock: vi.fn(),
}));

vi.mock("@repo/api/modules/racing/horses/procedures/get-published-horse", () => ({
	getPublishedHorse: { callable: () => findMock },
}));
vi.mock("@repo/api/modules/racing/horses/procedures/get-horse-updates", () => ({
	getHorseUpdatesProcedure: { callable: () => updatesMock },
}));
vi.mock("@repo/api/modules/racing/horses/procedures/get-horse-follows-enabled", () => ({
	getHorseFollowsEnabledProcedure: { callable: () => enabledMock },
}));

import { loadHorseDetail } from "../load-horse-detail";

const horse = {
	id: "h1",
	organizationId: "org-1",
	name: "Shadowfax",
	status: "IN_TRAINING",
	inviteOnly: false,
	isFollowing: false,
	photos: [],
	profileLine: null,
	entries: [],
};

beforeEach(() => {
	vi.clearAllMocks();
	updatesMock.mockResolvedValue([]);
	enabledMock.mockResolvedValue({ enabled: false });
});

describe("loadHorseDetail", () => {
	it("returns null (404) when the API says NOT_FOUND, e.g. an invite-only horse not followed", async () => {
		findMock.mockRejectedValue(
			Object.assign(new Error("Horse not found"), { code: "NOT_FOUND" }),
		);
		expect(await loadHorseDetail("h1", "org-1", new Headers())).toBeNull();
		expect(updatesMock).not.toHaveBeenCalled();
	});

	it("rethrows other errors", async () => {
		findMock.mockRejectedValue(Object.assign(new Error("nope"), { code: "FORBIDDEN" }));
		await expect(loadHorseDetail("h1", "org-1", new Headers())).rejects.toThrow("nope");
	});

	it("returns null for a horse from another org", async () => {
		findMock.mockResolvedValue({ ...horse, organizationId: "org-2" });
		expect(await loadHorseDetail("h1", "org-1", new Headers())).toBeNull();
	});

	it("passes the org to updates, and survives an updates failure", async () => {
		findMock.mockResolvedValue(horse);
		updatesMock.mockRejectedValue(new Error("boom"));
		const res = await loadHorseDetail("h1", "org-1", new Headers());
		expect(updatesMock).toHaveBeenCalledWith({ horseId: "h1", organizationId: "org-1" });
		expect(res?.horse.name).toBe("Shadowfax");
		expect(res?.horse.updates).toEqual([]);
		expect(res?.followsEnabled).toBe(false);
	});
});
