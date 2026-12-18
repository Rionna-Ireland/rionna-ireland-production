/**
 * create-checkout-link guards:
 * - S12-09 / D39: while public signup is closed, only admins, users with a
 *   Member row in the club, or users with a pending invitation may check out.
 * - S12-10 A3: always require an acceptance of the current terms.
 * - D29: still refuses a user who is a member of another club.
 */

import { call } from "@orpc/server";
import { CURRENT_AGE_CONFIRMATION_VERSION, CURRENT_TERMS_VERSION } from "@repo/utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
	mockGetSession,
	mockMemberFindFirst,
	mockLegalFindFirst,
	mockGetOrganizationById,
	mockHasPendingInvitation,
	mockCreateCheckoutLinkFn,
	mockPurchaseFindFirst,
	mockCreatePortalLinkFn,
	mockLogger,
	mockFindPrice,
	mockGetPriceId,
} = vi.hoisted(() => ({
	mockFindPrice: vi.fn(),
	mockGetPriceId: vi.fn(),
	mockPurchaseFindFirst: vi.fn(),
	mockCreatePortalLinkFn: vi.fn(),
	mockLogger: { info: vi.fn(), error: vi.fn() },
	mockGetSession: vi.fn(),
	mockMemberFindFirst: vi.fn(),
	mockLegalFindFirst: vi.fn(),
	mockGetOrganizationById: vi.fn(),
	mockHasPendingInvitation: vi.fn(),
	mockCreateCheckoutLinkFn: vi.fn(),
}));

vi.mock("@repo/auth", () => ({ auth: { api: { getSession: mockGetSession } } }));
vi.mock("@repo/auth/lib/signup-guard", () => ({
	hasPendingInvitation: mockHasPendingInvitation,
}));

vi.mock("@repo/database", () => ({
	db: {
		member: { findFirst: mockMemberFindFirst },
		legalAcceptance: { findFirst: mockLegalFindFirst },
		purchase: { findFirst: mockPurchaseFindFirst },
	},
	getOrganizationById: mockGetOrganizationById,
}));

vi.mock("@repo/logs", () => ({ logger: mockLogger }));

vi.mock("@repo/payments", () => ({
	createCheckoutLink: mockCreateCheckoutLinkFn,
	createCustomerPortalLink: mockCreatePortalLinkFn,
	findPriceByPlanId: mockFindPrice,
	getCustomerIdFromEntity: vi.fn(async () => null),
	getProviderPriceIdByPlanId: mockGetPriceId,
}));

import { createCheckoutLink } from "../procedures/create-checkout-link";

const ORG_ID = "club";
const ctx = { context: { headers: new Headers() } };
const INPUT = {
	planId: "membership",
	type: "subscription" as const,
	interval: "month" as const,
	organizationId: ORG_ID,
};
const ORIGINAL = process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN;

function asUser(role: string | null = null) {
	mockGetSession.mockResolvedValue({
		user: { id: "u1", email: "a@example.com", name: "A", role },
		session: { id: "s1", activeOrganizationId: null },
	});
}

/** `db.member.findFirst` serves both the D29 (other org) and the club lookups. */
function memberRows({ otherOrg = false, club = false }: { otherOrg?: boolean; club?: boolean }) {
	mockMemberFindFirst.mockImplementation(async ({ where }) => {
		if (where.organizationId && typeof where.organizationId === "object") {
			return otherOrg ? { id: "m-other", organizationId: "other" } : null;
		}
		return club ? { id: "m-club" } : null;
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	delete process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN;
	asUser();
	memberRows({});
	mockHasPendingInvitation.mockResolvedValue(false);
	// Current terms and 18+ confirmation, keyed by document.
	mockLegalFindFirst.mockImplementation(async ({ where }: { where: { document: string } }) => ({
		version:
			where.document === "terms" ? CURRENT_TERMS_VERSION : CURRENT_AGE_CONFIRMATION_VERSION,
	}));
	mockGetOrganizationById.mockResolvedValue({ id: ORG_ID, members: [] });
	mockCreateCheckoutLinkFn.mockResolvedValue("https://checkout.example/1");
	mockPurchaseFindFirst.mockResolvedValue(null);
	mockFindPrice.mockReturnValue({ amount: 10 });
	mockGetPriceId.mockReturnValue("price_1");
});

describe("createCheckoutLink — existing active subscription (W-10)", () => {
	it("returns the billing portal instead of a second checkout", async () => {
		process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN = "true";
		mockPurchaseFindFirst.mockResolvedValue({ customerId: "cus_1", subscriptionId: "sub_1" });
		mockCreatePortalLinkFn.mockResolvedValue("https://portal.example/1");

		await expect(call(createCheckoutLink, INPUT, ctx)).resolves.toEqual({
			checkoutLink: "https://portal.example/1",
		});
		expect(mockPurchaseFindFirst.mock.calls[0][0].where).toEqual({
			userId: "u1",
			type: "SUBSCRIPTION",
			status: { in: ["active", "trialing", "past_due"] },
		});
		expect(mockCreatePortalLinkFn).toHaveBeenCalledWith(
			expect.objectContaining({ customerId: "cus_1", subscriptionId: "sub_1" }),
		);
		expect(mockCreateCheckoutLinkFn).not.toHaveBeenCalled();
	});

	it("logs and returns INTERNAL_SERVER_ERROR when the portal link fails", async () => {
		mockPurchaseFindFirst.mockResolvedValue({ customerId: "cus_1", subscriptionId: "sub_1" });
		mockCreatePortalLinkFn.mockRejectedValue(new Error("stripe down"));

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "INTERNAL_SERVER_ERROR",
		});
		expect(mockLogger.error).toHaveBeenCalled();
	});
});

afterEach(() => {
	if (ORIGINAL === undefined) {
		delete process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN;
	} else {
		process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN = ORIGINAL;
	}
});

describe("createCheckoutLink — signup closed (D39)", () => {
	it("refuses a role-less user with no membership or invitation", async () => {
		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "PRECONDITION_FAILED",
		});
		expect(mockCreateCheckoutLinkFn).not.toHaveBeenCalled();
	});

	it("allows a user with a Member row in the club", async () => {
		memberRows({ club: true });

		await expect(call(createCheckoutLink, INPUT, ctx)).resolves.toEqual({
			checkoutLink: "https://checkout.example/1",
		});
	});

	it("allows a user with a pending invitation", async () => {
		mockHasPendingInvitation.mockResolvedValue(true);

		await expect(call(createCheckoutLink, INPUT, ctx)).resolves.toBeDefined();
		expect(mockHasPendingInvitation).toHaveBeenCalledWith("a@example.com");
	});

	it("allows club admins", async () => {
		asUser("admin");

		await expect(call(createCheckoutLink, INPUT, ctx)).resolves.toBeDefined();
	});
});

describe("createCheckoutLink — signup open", () => {
	beforeEach(() => {
		process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN = "true";
	});

	it("allows a role-less user who accepted the terms", async () => {
		await expect(call(createCheckoutLink, INPUT, ctx)).resolves.toBeDefined();
		expect(mockHasPendingInvitation).not.toHaveBeenCalled();
	});

	it("refuses a user who has not accepted the current terms", async () => {
		mockLegalFindFirst.mockResolvedValue(null);

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "PRECONDITION_FAILED",
		});
		expect(mockCreateCheckoutLinkFn).not.toHaveBeenCalled();
	});

	it("checks the user's latest acceptance regardless of org, like the /accept-terms gate", async () => {
		await call(createCheckoutLink, INPUT, ctx);

		expect(mockLegalFindFirst).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { userId: "u1", document: "terms" },
				orderBy: { acceptedAt: "desc" },
			}),
		);
	});

	it("refuses a user who accepted the terms but never confirmed 18+", async () => {
		mockLegalFindFirst.mockImplementation(async ({ where }: { where: { document: string } }) =>
			where.document === "terms" ? { version: CURRENT_TERMS_VERSION } : null,
		);

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "PRECONDITION_FAILED",
		});
	});

	it("refuses when the latest acceptance is a stale version", async () => {
		mockLegalFindFirst.mockResolvedValue({ version: "2000-01-01" });

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "PRECONDITION_FAILED",
		});
	});

	it("keeps the D29 other-club conflict", async () => {
		memberRows({ otherOrg: true });

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "CONFLICT",
		});
	});
});

describe("createCheckoutLink — terms are required even for invitees while closed", () => {
	it("refuses an invited user without an acceptance", async () => {
		memberRows({ club: true });
		mockLegalFindFirst.mockResolvedValue(null);

		await expect(call(createCheckoutLink, INPUT, ctx)).rejects.toMatchObject({
			code: "PRECONDITION_FAILED",
		});
	});
});

describe("createCheckoutLink: currency", () => {
	beforeEach(() => {
		process.env.NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN = "true";
	});

	it("defaults to EUR", async () => {
		await call(createCheckoutLink, INPUT, ctx);
		expect(mockGetPriceId).toHaveBeenCalledWith("membership", {
			type: "subscription",
			interval: "month",
			currency: "EUR",
		});
		expect(mockFindPrice).toHaveBeenCalledWith(
			"membership",
			expect.objectContaining({ currency: "EUR" }),
		);
	});

	it("picks the GBP price when asked", async () => {
		mockGetPriceId.mockReturnValue("price_gbp");
		await call(createCheckoutLink, { ...INPUT, currency: "GBP" as const }, ctx);
		expect(mockGetPriceId).toHaveBeenCalledWith(
			"membership",
			expect.objectContaining({ currency: "GBP" }),
		);
		expect(mockCreateCheckoutLinkFn).toHaveBeenCalledWith(
			expect.objectContaining({ priceId: "price_gbp" }),
		);
	});

	it("fails loudly, without charging the other currency, when the price id is unset", async () => {
		mockGetPriceId.mockReturnValue(null);
		await expect(
			call(createCheckoutLink, { ...INPUT, currency: "GBP" as const }, ctx),
		).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
		expect(mockCreateCheckoutLinkFn).not.toHaveBeenCalled();
	});

	it("rejects an unsupported currency", async () => {
		await expect(
			call(createCheckoutLink, { ...INPUT, currency: "USD" as never }, ctx),
		).rejects.toBeDefined();
	});
});
