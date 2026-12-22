import { ORPCError } from "@orpc/client";
import { db, listPublishedHorseUpdates } from "@repo/database";
import { z } from "zod";

import { memberProcedure } from "../../../../orpc/procedures";
import { canAccessHorse } from "../lib/horse-access";
import { bodyTextFromJson } from "../lib/member-post-body-text";

/**
 * Member-facing horse updates (S8-01a2) — the consolidated replacement for
 * the standalone wellbeing timeline. Horse updates are authored as
 * MemberPosts (audienceType "horse") from the admin's "Horse updates" tab;
 * this returns the published ones for a single horse, newest first.
 */
export const getHorseUpdatesProcedure = memberProcedure
	.route({
		method: "GET",
		path: "/horses/{horseId}/updates",
		tags: ["Horses"],
		summary: "Get a horse's published updates",
		description:
			"Published horse updates (wellbeing/general/race), newest first, visible to members",
	})
	.input(
		z.object({
			horseId: z.string(),
			// The saas web app passes the org it resolved from the URL slug (its
			// sessions carry no activeOrganizationId); mobile omits it.
			organizationId: z.string().optional(),
		}),
	)
	.handler(async ({ input, context }) => {
		const organizationId = input.organizationId ?? context.session.activeOrganizationId;
		if (!organizationId) {
			throw new ORPCError("BAD_REQUEST", { message: "No active organization" });
		}

		const horse = await db.horse.findFirst({
			where: {
				id: input.horseId,
				organizationId,
				publishedAt: { not: null },
			},
			select: { id: true, inviteOnly: true },
		});
		if (!horse) {
			throw new ORPCError("NOT_FOUND", { message: "Horse not found" });
		}

		// S9-05: an invite-only horse the caller doesn't follow is indistinguishable
		// from a nonexistent one — same error, no existence leak.
		if (
			!(await canAccessHorse({
				organizationId,
				userId: context.user.id,
				horse,
			}))
		) {
			throw new ORPCError("NOT_FOUND", { message: "Horse not found" });
		}

		const posts = await listPublishedHorseUpdates({
			organizationId,
			horseId: input.horseId,
		});

		return posts.map((post) => ({
			id: post.id,
			// Rows written before trainers were removed still store "trainer".
			updateType: (post.updateType === "trainer" ? "general" : post.updateType) as
				| "wellbeing"
				| "general"
				| "race"
				| null,
			title: post.title,
			bodyText: bodyTextFromJson(post.bodyJson),
			publishedAt: post.publishedAt,
			circlePostId: post.circlePostId,
		}));
	});
