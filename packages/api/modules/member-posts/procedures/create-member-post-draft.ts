import { createMemberPost } from "@repo/database";
import { z } from "zod";

import { adminProcedure } from "../../../orpc/procedures";

const audienceType = z.enum(["horse", "community", "insideTrack", "charity"]);
const updateType = z.enum(["trainer", "wellbeing", "general", "race"]);

/**
 * Create a member-post draft. Nothing reaches Circle here — the draft is
 * pre-Circle authoring state; publishing happens on the explicit, audience-
 * naming publish click (see publishMemberPost).
 */
export const createMemberPostDraft = adminProcedure
	.route({
		method: "POST",
		path: "/admin/member-posts",
		tags: ["MemberPosts"],
		summary: "Create a member post draft",
	})
	.input(
		z
			.object({
				organizationId: z.string(),
				audienceType,
				horseId: z.string().optional(),
				updateType: updateType.optional(),
				title: z.string().min(1),
				bodyJson: z.unknown().default({}),
				bodyHtml: z.string().optional(),
				videoUrl: z.string().url().optional(),
			})
			.refine((v) => v.audienceType !== "horse" || Boolean(v.horseId), {
				message: "A horse update needs a horse.",
				path: ["horseId"],
			})
			// S18-04: community-wide posts (welfare lead, vets) may carry only the Wellbeing tag.
			.refine(
				(v) =>
					(v.audienceType !== "community" && v.audienceType !== "charity") ||
					!v.updateType ||
					v.updateType === "wellbeing",
				{
					message: "Only the Wellbeing tag can be used without a horse.",
					path: ["updateType"],
				},
			)
			.refine((v) => v.audienceType !== "insideTrack" || (!v.horseId && !v.updateType), {
				message: "An Inside Track piece has no horse or update type.",
				path: ["horseId"],
			}),
	)
	.handler(async ({ input, context }) => {
		return await createMemberPost({
			organizationId: input.organizationId,
			authorUserId: context.user.id,
			audienceType: input.audienceType,
			horseId: input.horseId ?? null,
			updateType: input.updateType ?? null,
			title: input.title,
			bodyJson: input.bodyJson as object,
			bodyHtml: input.bodyHtml ?? null,
			videoUrl: input.videoUrl ?? null,
		});
	});
