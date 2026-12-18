import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../database/prisma/client", () => ({ db: {} }));

import { replaceCharityPartners } from "../../../../database/prisma/queries/charity-config";

function fakeClient(opts: { configFound: boolean; existingIds: string[] }) {
	return {
		charityConfig: {
			findFirst: vi.fn().mockResolvedValue(opts.configFound ? { id: "c1" } : null),
		},
		charity: {
			findMany: vi.fn().mockResolvedValue(opts.existingIds.map((id) => ({ id }))),
			deleteMany: vi.fn(),
			updateMany: vi.fn(),
			create: vi.fn(),
		},
	};
}
const P = { name: "n", description: null, url: null, logoUrl: null, active: true };

describe("replaceCharityPartners", () => {
	it("scopes the config lookup to the organization and rejects when it is not found", async () => {
		const c = fakeClient({ configFound: false, existingIds: [] });
		const r = await replaceCharityPartners(
			{ organizationId: "org1", configId: "c1", charities: [P] },
			c as never,
		);
		expect(r).toEqual({ ok: false, reason: "not_found" });
		expect(c.charityConfig.findFirst).toHaveBeenCalledWith(
			expect.objectContaining({ where: { id: "c1", organizationId: "org1" } }),
		);
		expect(c.charity.create).not.toHaveBeenCalled();
	});
	it("rejects an id from another config or organization and writes nothing", async () => {
		const c = fakeClient({ configFound: true, existingIds: ["a"] });
		const r = await replaceCharityPartners(
			{ organizationId: "org1", configId: "c1", charities: [{ ...P, id: "foreign" }] },
			c as never,
		);
		expect(r).toEqual({ ok: false, reason: "invalid_charity" });
		expect(c.charity.deleteMany).not.toHaveBeenCalled();
		expect(c.charity.updateMany).not.toHaveBeenCalled();
	});
	it("deletes unlisted rows, updates listed ones and creates new ones with array order as sortOrder", async () => {
		const c = fakeClient({ configFound: true, existingIds: ["a", "b"] });
		const r = await replaceCharityPartners(
			{
				organizationId: "org1",
				configId: "c1",
				charities: [
					{ ...P, id: "b" },
					{ ...P, name: "new" },
				],
			},
			c as never,
		);
		expect(r).toEqual({ ok: true });
		expect(c.charity.deleteMany).toHaveBeenCalledWith({
			where: { charityConfigId: "c1", id: { notIn: ["b"] } },
		});
		expect(c.charity.updateMany).toHaveBeenCalledWith({
			where: { id: "b", charityConfigId: "c1" },
			data: expect.objectContaining({ sortOrder: 0 }),
		});
		expect(c.charity.create).toHaveBeenCalledWith({
			data: expect.objectContaining({ name: "new", sortOrder: 1, charityConfigId: "c1" }),
		});
	});
});
