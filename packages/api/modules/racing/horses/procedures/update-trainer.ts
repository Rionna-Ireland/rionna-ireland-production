import { ORPCError } from "@orpc/server";
import { db } from "@repo/database";
import { logger } from "@repo/logs";
import { z } from "zod";

import { adminProcedure } from "../../../../orpc/procedures";

/**
 * S13-10: set a trainer's location (`null` clears it). Provider sync only fills
 * it while empty, so a value set here is an override.
 */
export const updateTrainer = adminProcedure
	.route({
		method: "PUT",
		path: "/admin/trainers/{trainerId}",
		tags: ["Horses"],
		summary: "Update trainer location",
	})
	.input(
		z.object({
			/** Defaults to the session's active organization. */
			organizationId: z.string().optional(),
			trainerId: z.string(),
			location: z.string().trim().nullable(),
		}),
	)
	.handler(async ({ input, context }) => {
		const activeOrgId = context.session.activeOrganizationId;
		const organizationId = input.organizationId ?? activeOrgId;
		if (!organizationId || organizationId !== activeOrgId) {
			throw new ORPCError("FORBIDDEN");
		}
		const trainer = await db.trainer.findFirst({
			where: { id: input.trainerId, organizationId },
		});
		if (!trainer) {
			throw new ORPCError("NOT_FOUND", { message: "Trainer not found" });
		}

		const updated = await db.trainer.update({
			where: { id: trainer.id },
			data: { location: input.location || null },
		});
		logger.info("Admin updated trainer", {
			event: "admin_trainer_updated",
			actorUserId: context.user.id,
			organizationId,
			trainerId: trainer.id,
			changedFields: ["location"],
		});
		return { ok: true as const, trainer: updated };
	});
