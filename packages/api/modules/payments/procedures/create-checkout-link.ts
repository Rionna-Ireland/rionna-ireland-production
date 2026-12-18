import { ORPCError } from "@orpc/client";
import { db, getOrganizationById } from "@repo/database";
import { logger } from "@repo/logs";
import {
	createCheckoutLink as createCheckoutLinkFn,
	createCustomerPortalLink,
	findPriceByPlanId,
	getCustomerIdFromEntity,
	getProviderPriceIdByPlanId,
	type PlanId,
} from "@repo/payments";
import { ACTIVE_SUBSCRIPTION_STATUSES } from "@repo/payments/lib/helper";
import { MEMBERSHIP_CURRENCIES } from "@repo/utils";
import { z } from "zod";

import { localeMiddleware } from "../../../orpc/middleware/locale-middleware";
import { protectedProcedure } from "../../../orpc/procedures";
import { hasAcceptedCurrentTerms } from "../../legal/lib/terms";
import { canCheckoutBeforeLaunch } from "../lib/checkout-eligibility";
import { resolveSafeRedirectUrl } from "../lib/safe-redirect-url";

export const createCheckoutLink = protectedProcedure
	.use(localeMiddleware)
	.route({
		method: "POST",
		path: "/payments/create-checkout-link",
		tags: ["Payments"],
		summary: "Create checkout link",
		description: "Creates a checkout link for a one-time or subscription product",
	})
	.input(
		z.object({
			planId: z.string(),
			type: z.enum(["one-time", "subscription"]),
			interval: z.enum(["month", "year"]).optional(),
			currency: z.enum(MEMBERSHIP_CURRENCIES).default("EUR"),
			redirectUrl: z.string().optional(),
			organizationId: z.string().optional(),
		}),
	)
	.handler(
		async ({
			input: { planId, redirectUrl, type, interval, currency, organizationId },
			context: { user, headers },
		}) => {
			const safeRedirectUrl = resolveSafeRedirectUrl(redirectUrl);

			// D29: a user may hold the "member" role in at most one organization.
			// Block checkout if they already have ANY Member row (regardless of role)
			// targeting a different org. Platform admins are exempt — they may shop
			// across orgs while impersonating.
			if (user.role !== "platformAdmin") {
				const existingMembership = await db.member.findFirst({
					where: {
						userId: user.id,
						...(organizationId ? { organizationId: { not: organizationId } } : {}),
					},
					select: { id: true, organizationId: true, role: true },
				});

				if (existingMembership) {
					throw new ORPCError("CONFLICT", {
						message:
							"This account is already a member of another club. Please use a different email to join a new club.",
					});
				}
			}

			// W-10: one live subscription per user. A second click goes to billing instead.
			const activePurchase = await db.purchase.findFirst({
				where: {
					userId: user.id,
					type: "SUBSCRIPTION",
					status: { in: [...ACTIVE_SUBSCRIPTION_STATUSES] },
				},
				select: { customerId: true, subscriptionId: true },
			});
			if (activePurchase) {
				try {
					const portalLink = await createCustomerPortalLink({
						customerId: activePurchase.customerId,
						subscriptionId: activePurchase.subscriptionId ?? undefined,
						redirectUrl: safeRedirectUrl,
					});
					if (!portalLink) {
						throw new ORPCError("INTERNAL_SERVER_ERROR");
					}
					return { checkoutLink: portalLink };
				} catch (e) {
					logger.error(e);
					throw new ORPCError("INTERNAL_SERVER_ERROR");
				}
			}

			// S12-09 / D39: while public signup is closed, "role-less" accounts (a
			// public signup that slipped through) can't pay; see checkout-eligibility.
			if (!(await canCheckoutBeforeLaunch(user, organizationId, headers))) {
				throw new ORPCError("PRECONDITION_FAILED", {
					message: "Memberships open at launch. Join the waitlist to hear when they do.",
				});
			}

			// S12-10 A3: nobody becomes a member without accepting the current terms,
			// whether signup is open or closed. Same check as the /accept-terms gate
			// (org-agnostic, D37), so the two can never disagree.
			if (!(await hasAcceptedCurrentTerms({ userId: user.id }))) {
				throw new ORPCError("PRECONDITION_FAILED", {
					message: "Please accept the current Terms & Conditions before subscribing.",
				});
			}

			// Checkout happens before the webhook creates the Member row, so a
			// pre-existing org membership cannot be required here.
			const customerId = await getCustomerIdFromEntity({
				userId: user.id,
			});

			const normalizedType = type === "subscription" ? "subscription" : "one-time";
			const selection = { type: normalizedType, interval, currency } as const;
			const price = findPriceByPlanId(planId as PlanId, selection);
			const priceId = getProviderPriceIdByPlanId(planId as PlanId, selection);

			if (!price) {
				throw new ORPCError("NOT_FOUND");
			}
			// Never fall back to the other currency: a missing Stripe id is a setup error.
			if (!priceId) {
				logger.error(`No Stripe price id configured for ${planId} ${interval} ${currency}`);
				throw new ORPCError("INTERNAL_SERVER_ERROR", {
					message: `No ${currency} price is configured for this plan.`,
				});
			}

			const trialPeriodDays =
				price && "trialPeriodDays" in price ? price.trialPeriodDays : undefined;

			const organization = organizationId
				? await getOrganizationById(organizationId)
				: undefined;

			if (organization === null) {
				throw new ORPCError("NOT_FOUND");
			}

			const seats =
				organization && price && "seatBased" in price && price.seatBased
					? organization.members.length
					: undefined;

			try {
				const checkoutLink = await createCheckoutLinkFn({
					type,
					priceId,
					email: user.email,
					name: user.name ?? "",
					redirectUrl: safeRedirectUrl,
					userId: user.id,
					...(organizationId ? { organizationId } : {}),
					trialPeriodDays,
					seats,
					customerId: customerId ?? undefined,
				});

				if (!checkoutLink) {
					throw new ORPCError("INTERNAL_SERVER_ERROR");
				}

				return { checkoutLink };
			} catch (e) {
				logger.error(e);
				throw new ORPCError("INTERNAL_SERVER_ERROR");
			}
		},
	);
