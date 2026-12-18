import {
	createCharityConfig,
	db,
	getCurrentCharityConfig,
	replaceCharityPartners,
	updateCharityConfig,
} from "@repo/database";
import { logger } from "@repo/logs";

import { adminProcedure } from "../../../../orpc/procedures";
import { syncCharityRevenue } from "../../lib/sync-charity-revenue";
import { charityWriteInput, toCharityWriteData } from "./charity-input";

/** Create-or-update the org's current charity and its partners. A new row or a changed startDate re-syncs Stripe revenue. */
export const saveCharity = adminProcedure
	.route({
		method: "POST",
		path: "/admin/charity/save",
		tags: ["Charity"],
		summary: "Save the current charity",
	})
	.input(charityWriteInput)
	.handler(async ({ input, context }) => {
		const { organizationId, ...rest } = input;
		const { config: data, charities } = toCharityWriteData(rest);
		const current = await getCurrentCharityConfig({ organizationId });
		if (!current) {
			const config = await createCharityConfig({ organizationId, ...data, charities });
			logger.info("Admin created charity config", {
				event: "admin_charity_config_created",
				actorUserId: context.user.id,
				organizationId,
				configId: config.id,
			});
			await syncCharityRevenue({ organizationId });
			return { ok: true as const, config };
		}
		const startDateChanged = current.startDate.getTime() !== data.startDate.getTime();
		// Partners and config columns change together or not at all.
		const result = await db.$transaction(async (tx) => {
			const partners = await replaceCharityPartners(
				{ organizationId, configId: current.id, charities },
				tx,
			);
			if (!partners.ok) return partners;
			const config = await updateCharityConfig(
				{ organizationId, configId: current.id, data },
				tx,
			);
			if (!config) return { ok: false as const, reason: "not_found" as const };
			return { ok: true as const, config };
		});
		if (!result.ok) return { ok: false as const, reason: result.reason };
		logger.info("Admin updated charity config", {
			event: "admin_charity_config_updated",
			actorUserId: context.user.id,
			organizationId,
			configId: current.id,
		});
		if (startDateChanged) await syncCharityRevenue({ organizationId });
		return { ok: true as const, config: result.config };
	});
