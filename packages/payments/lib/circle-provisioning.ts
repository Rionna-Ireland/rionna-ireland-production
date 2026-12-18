/**
 * Circle Member Provisioning Orchestration
 *
 * These functions coordinate between the CircleService interface and
 * Prisma. Called from Stripe webhook handlers (S1-04) and the auth
 * deletion hook.
 *
 * @see Architecture/specs/S1-05-circle-provisioning.md
 */

import { db, listAutoJoinSpaceIds, parseOrgMetadata } from "@repo/database";
import { logger } from "@repo/logs";

import { syncCircleSpaceMembership } from "./circle-space-membership";
import { createCircleService } from "./circle/index";

/**
 * Provision a new member in Circle.
 * Called from Stripe webhook handler on subscription.created.
 */
export async function provisionCircleMember(
	member: { id: string; userId: string; organizationId: string },
	idempotencyKey: string,
): Promise<void> {
	const org = await db.organization.findUnique({
		where: { id: member.organizationId },
	});
	if (!org?.slug) {
		logger.warn("[Circle] Organization not found for provisioning", {
			organizationId: member.organizationId,
		});
		return;
	}

	const service = createCircleService(org.slug);

	const user = await db.user.findUnique({ where: { id: member.userId } });
	if (!user) {
		logger.warn("[Circle] User not found for provisioning", {
			userId: member.userId,
		});
		return;
	}

	// S12-02b review fix: join the member into every admin-chosen autoJoin
	// space at creation time instead of relying solely on the next daily
	// reconcile pass. `listAutoJoinSpaceIds` is pure over `OrganizationMetadata`
	// (lives in @repo/database, not @repo/api — see the module-cycle note
	// further down this file) so it's safe to call from this hot path.
	const outcome = await service.createMember({
		email: user.email,
		name: user.name ?? user.email,
		ssoUserId: user.id,
		spaceIds: listAutoJoinSpaceIds(parseOrgMetadata(org.metadata ?? null)),
		idempotencyKey,
	});

	if (!outcome.ok) {
		// Don't throw — let the Stripe webhook succeed so Stripe doesn't retry.
		// Mark the member so S1-06 reconciliation picks up the provisioning
		// work on the next cron tick (ticket D9 — no heroic retries in the hot path).
		await db.member.update({
			where: { id: member.id },
			data: {
				circleMemberId: null,
				circleStatus: "provisioning_failed",
			},
		});
		logger.error("[Circle] Member provisioning failed; deferring to reconciliation", {
			surface: "circle.provisioning",
			memberId: member.id,
			userId: member.userId,
			organizationId: member.organizationId,
			reason: outcome.reason,
			retriable: outcome.retriable,
		});
		return;
	}

	await db.member.update({
		where: { id: member.id },
		data: {
			circleMemberId: outcome.data.circleMemberId,
			circleProvisionedAt: new Date(),
			circleStatus: "active",
		},
	});

	// Pre-confirm the new member's Circle profile so they don't hit the signup
	// profile gate on their first session. Fail-open: a confirm failure must
	// never throw or block provisioning — reconciliation/lazy confirm covers it.
	const confirm = await service.confirmMemberProfile(
		outcome.data.circleMemberId,
		user.name ?? user.email,
	);
	if (confirm.ok) {
		await db.member.update({
			where: { id: member.id },
			data: { circleProfileConfirmedAt: new Date() },
		});
	} else {
		logger.warn("[Circle] Profile pre-confirm failed; will retry lazily on first session", {
			surface: "circle.provisioning",
			memberId: member.id,
			reason: confirm.reason,
		});
	}

	// S6-07 Surface D: auto-follow the new member to every published horse in
	// the org unless the admin has turned it off (metadata.horseAutoFollow,
	// default true when unset). Fail-safe: wrapped in try/catch so any error
	// is logged and swallowed — provisioning has already succeeded above and
	// must not be blocked or rolled back by this step.
	//
	// NOTE: the DRY follow helpers live in @repo/api
	// (modules/racing/horses/lib/horse-follows.ts) but are intentionally NOT
	// imported here — @repo/payments must not depend on @repo/api, that would
	// create a package import cycle. The single createMany call is inlined.
	//
	// S8-03 §3: also join the new member to each followed horse's Circle
	// space (same package, direct import — no cycle). Best-effort/sequential,
	// stays inside this same catch-all; a join failure never blocks or
	// unwinds provisioning.
	//
	// S8-04 §5: skip entirely when the org's features.horseFollows kill-switch
	// is off — no follow rows created while disabled (per the spec's
	// consumer table).
	//
	// S9-05: invite-only horses are excluded from the query — auto-follow must
	// not hand out access that's meant to be admin-invited.
	try {
		const metadata = parseOrgMetadata(org.metadata ?? null);
		const horseAutoFollow = metadata.horseAutoFollow;
		const horseFollowsEnabled = metadata.features?.horseFollows !== false;
		if (horseFollowsEnabled && horseAutoFollow !== false) {
			const publishedHorses = await db.horse.findMany({
				where: {
					organizationId: member.organizationId,
					publishedAt: { not: null },
					inviteOnly: false,
				},
				select: { id: true },
			});
			if (publishedHorses.length > 0) {
				await db.horseFollow.createMany({
					data: publishedHorses.map((horse) => ({
						organizationId: member.organizationId,
						userId: member.userId,
						horseId: horse.id,
					})),
					skipDuplicates: true,
				});

				for (const horse of publishedHorses) {
					await syncCircleSpaceMembership({
						organizationId: member.organizationId,
						userId: member.userId,
						horseId: horse.id,
						action: "join",
					});
				}
			}
		}
	} catch (error) {
		logger.warn("[Circle] Horse auto-follow failed; continuing without blocking provisioning", {
			surface: "circle.provisioning",
			memberId: member.id,
			organizationId: member.organizationId,
			error: error instanceof Error ? error.message : String(error),
		});
	}

	logger.info("[Circle] Member provisioned", {
		memberId: member.id,
		circleMemberId: outcome.data.circleMemberId,
	});
}

/**
 * Deactivate a member in Circle (preserves their posts).
 * Called on subscription.deleted and from the guided-removal flow (S2-10).
 *
 * Returns true when the member was deactivated, false when it failed (and was
 * deferred to reconciliation). The webhook caller ignores the result; the
 * guided-removal orchestration uses it to decide whether to proceed to the
 * irreversible Member-row delete.
 */
export async function deactivateCircleMember(member: {
	id: string;
	circleMemberId: string;
}): Promise<boolean> {
	const dbMember = await db.member.findUnique({
		where: { id: member.id },
		include: { organization: true },
	});
	if (!dbMember?.organization?.slug) return false;

	const service = createCircleService(dbMember.organization.slug);
	const outcome = await service.deactivateMember(member.circleMemberId);

	if (!outcome.ok) {
		// Don't throw — reconciliation will retry on next tick.
		logger.error("[Circle] Member deactivation failed; deferring to reconciliation", {
			surface: "circle.provisioning",
			memberId: member.id,
			organizationId: dbMember.organizationId,
			circleMemberId: member.circleMemberId,
			reason: outcome.reason,
			retriable: outcome.retriable,
		});
		return false;
	}

	await db.member.update({
		where: { id: member.id },
		data: { circleStatus: "deactivated" },
	});

	logger.info("[Circle] Member deactivated", {
		memberId: member.id,
		circleMemberId: member.circleMemberId,
	});

	return true;
}

/**
 * Reactivate a member in Circle.
 * Called on re-subscribe and from the reconcile sweep. Returns true when
 * reactivated, false when it failed (left for the next reconcile tick).
 */
export async function reactivateCircleMember(
	member: {
		id: string;
		circleMemberId: string;
	},
	subscriptionId: string,
): Promise<boolean> {
	const dbMember = await db.member.findUnique({
		where: { id: member.id },
		include: { organization: true },
	});
	if (!dbMember?.organization?.slug) return false;

	const user = await db.user.findUnique({ where: { id: dbMember.userId } });
	if (!user) return false;

	const service = createCircleService(dbMember.organization.slug);
	const outcome = await service.reactivateMember({
		email: user.email,
		name: user.name ?? user.email,
		ssoUserId: user.id,
		spaceIds: listAutoJoinSpaceIds(parseOrgMetadata(dbMember.organization.metadata ?? null)),
		// Stable across retries of one subscription, new for each re-subscribe (W-05).
		idempotencyKey: `reactivate-${member.id}-${subscriptionId}`,
	});

	if (!outcome.ok) {
		logger.error("[Circle] Member reactivation failed; deferring to reconciliation", {
			surface: "circle.provisioning",
			memberId: member.id,
			organizationId: dbMember.organizationId,
			circleMemberId: member.circleMemberId,
			reason: outcome.reason,
			retriable: outcome.retriable,
		});
		return false;
	}

	// Deactivating also wipes Circle's profile confirmation, and an unconfirmed member stays
	// inactive with no spaces. Leave the status alone on failure so reconciliation retries.
	const confirm = await service.confirmMemberProfile(
		member.circleMemberId,
		user.name ?? user.email,
	);
	if (!confirm.ok) {
		logger.error(
			"[Circle] Profile confirm failed on reactivation; deferring to reconciliation",
			{
				surface: "circle.provisioning",
				memberId: member.id,
				circleMemberId: member.circleMemberId,
				reason: confirm.reason,
			},
		);
		return false;
	}

	await db.member.update({
		where: { id: member.id },
		data: { circleStatus: "active", circleProfileConfirmedAt: new Date() },
	});

	// Back into the spaces of the horses they already follow. Best-effort: the sync never
	// throws, and the daily reconcile repairs anything missed.
	const follows = await db.horseFollow.findMany({
		where: { organizationId: dbMember.organizationId, userId: user.id },
		select: { horseId: true },
	});
	for (const { horseId } of follows) {
		await syncCircleSpaceMembership({
			organizationId: dbMember.organizationId,
			userId: user.id,
			horseId,
			action: "join",
		});
	}

	logger.info("[Circle] Member reactivated", {
		memberId: member.id,
		circleMemberId: member.circleMemberId,
	});

	return true;
}

/**
 * Delete a member and all their content from Circle.
 * Called from user deletion hook (GDPR).
 */
export async function deleteCircleMember(circleMemberId: string): Promise<void> {
	const member = await db.member.findFirst({
		where: { circleMemberId },
		include: { organization: true },
	});
	if (!member?.organization?.slug) {
		logger.warn("[Circle] No member found for Circle ID during deletion", {
			circleMemberId,
		});
		return;
	}

	const service = createCircleService(member.organization.slug);
	const outcome = await service.deleteMember(circleMemberId);

	if (!outcome.ok) {
		logger.error("[Circle] Member deletion failed", {
			surface: "circle.provisioning",
			circleMemberId,
			memberId: member.id,
			organizationId: member.organizationId,
			reason: outcome.reason,
			retriable: outcome.retriable,
		});
		return;
	}

	logger.info("[Circle] Member deleted", { circleMemberId });
}
