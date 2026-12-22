import { call } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
	getSession: vi.fn(),
	orgFind: vi.fn(),
	memberFindFirst: vi.fn(),
	memberFindMany: vi.fn(),
	trainerFindFirst: vi.fn(),
	trainerUpdate: vi.fn(),
}));

vi.mock("@repo/auth", () => ({ auth: { api: { getSession: m.getSession } } }));
vi.mock("@repo/database", () => ({
	db: {
		organization: { findUnique: m.orgFind },
		member: { findFirst: m.memberFindFirst, findMany: m.memberFindMany },
		trainer: {
			findFirst: m.trainerFindFirst,
			update: m.trainerUpdate,
		},
	},
}));
vi.mock("@repo/logs", () => ({
	logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), log: vi.fn() },
}));
vi.mock("@repo/payments/lib/circle", () => ({
	circleFetch: (url: string, init?: RequestInit) => fetch(url, init),
	clearCachedMemberToken: vi.fn(),
	createCircleService: vi.fn(() => ({
		getMemberToken: vi.fn(async () => ({ ok: true, data: { accessToken: "jwt" } })),
	})),
	getCircleHeadlessApiBaseUrl: vi.fn(() => "https://app.circle.so/api/headless/v1"),
}));

import { updateTrainer } from "../../racing/horses/procedures/update-trainer";
import { getPostComments } from "../procedures/get-post-comments";

const ctx = { context: { headers: new Headers() } };
const ADMIN = { id: "uA", role: "admin" };
const SESSION = { id: "s", activeOrganizationId: "org1" };

beforeEach(() => {
	vi.clearAllMocks();
	m.getSession.mockResolvedValue({ user: ADMIN, session: SESSION });
	m.orgFind.mockResolvedValue({ id: "org1", slug: "rionna" });
	m.memberFindFirst.mockResolvedValue({ circleMemberId: "900" });
	m.memberFindMany.mockResolvedValue([]);
});

describe("getPostComments authorRole", () => {
	it("stamps roles on comments and replies with one batched lookup; real author kept", async () => {
		m.memberFindMany.mockResolvedValue([
			{ circleMemberId: "501", userId: "uT", role: "member" },
			{ circleMemberId: "502", userId: "uS", role: "owner" },
		]);
		const comment = (id: number, member: number, replies: unknown[] = []) => ({
			id,
			name: "x",
			author: { community_member_id: member, name: `Member ${member}` },
			replies,
		});
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ({
				ok: true,
				status: 200,
				json: async () => ({
					records: [comment(1, 501, [comment(2, 502)]), comment(3, 777)],
					has_next_page: false,
				}),
			})),
		);
		const res = await call(getPostComments, { organizationId: "org1", postId: "10" }, ctx);
		expect(res.comments[0]).toMatchObject({ authorRole: null, authorName: "Member 501" });
		expect(res.comments[0]?.replies[0]).toMatchObject({ authorRole: "staff" });
		expect(res.comments[1]).toMatchObject({ authorRole: null });
		expect(m.memberFindMany).toHaveBeenCalledTimes(1);
	});
});

describe("updateTrainer", () => {
	it("sets the location of a trainer in this org, and rejects unknown ones", async () => {
		m.trainerFindFirst.mockResolvedValueOnce({ id: "t1" });
		m.trainerUpdate.mockResolvedValue({ id: "t1" });
		const input = { organizationId: "org1", trainerId: "t1", location: " Kildare " };
		expect(await call(updateTrainer, input, ctx)).toMatchObject({ ok: true });
		expect(m.trainerUpdate).toHaveBeenCalledWith({
			where: { id: "t1" },
			data: { location: "Kildare" },
		});
		m.trainerFindFirst.mockResolvedValueOnce(null);
		await expect(call(updateTrainer, input, ctx)).rejects.toThrow();
	});
});
