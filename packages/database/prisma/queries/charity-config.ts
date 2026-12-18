import { db } from "../client";
import type { Prisma } from "../generated/client";

/** Anything that can run a `charityConfig` write: the global client, or a `db.$transaction` callback's `tx`. */
type CharityConfigClient = typeof db | Prisma.TransactionClient;

export interface CharityWriteData {
	charityName: string;
	description: string;
	logoUrl: string | null;
	websiteUrl: string | null;
	percentage: number;
	startDate: Date;
	goalCents: number | null;
	manualOverrideCents: number | null;
	pollId: string | null;
}

/** A partner as written by the admin; `id` is set for an existing row, absent for a new one. */
export interface CharityPartnerWrite {
	id?: string;
	name: string;
	description: string | null;
	url: string | null;
	logoUrl: string | null;
	active: boolean;
}

/** Admin order: the array position is the sortOrder. */
const partnerCreateRows = (charities: CharityPartnerWrite[]) =>
	charities.map(({ id: _id, ...c }, sortOrder) => ({ ...c, sortOrder }));

const withCharities = {
	charities: { orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }] },
};

export async function getCurrentCharityConfig(args: { organizationId: string }) {
	return db.charityConfig.findFirst({
		where: { organizationId: args.organizationId, endedAt: null },
		orderBy: { startDate: "desc" },
		include: withCharities,
	});
}

export async function listCharityHistory(args: { organizationId: string }) {
	return db.charityConfig.findMany({
		where: { organizationId: args.organizationId, endedAt: { not: null } },
		orderBy: { endedAt: "desc" },
		include: withCharities,
	});
}

/** For the daily cron: every org that has a current charity. */
export async function listOrgIdsWithCurrentCharity(): Promise<string[]> {
	const rows = await db.charityConfig.findMany({
		where: { endedAt: null },
		select: { organizationId: true },
		distinct: ["organizationId"],
	});
	return rows.map((r) => r.organizationId);
}

/** Creates a programme with its partners in one write (ids on partners are ignored). */
export async function createCharityConfig(
	data: CharityWriteData & { organizationId: string; charities: CharityPartnerWrite[] },
	client: CharityConfigClient = db,
) {
	const { charities, ...config } = data;
	return client.charityConfig.create({
		data: { ...config, charities: { create: partnerCreateRows(charities) } },
	});
}

export async function updateCharityConfig(
	args: { organizationId: string; configId: string; data: Partial<CharityWriteData> },
	client: CharityConfigClient = db,
) {
	const result = await client.charityConfig.updateMany({
		where: { id: args.configId, organizationId: args.organizationId },
		data: args.data,
	});
	if (result.count === 0) return null;
	return client.charityConfig.findFirst({
		where: { id: args.configId, organizationId: args.organizationId },
	});
}

/**
 * Makes the programme's partners match `charities`: rows not listed are deleted, listed ids are
 * updated, id-less entries are created, array order becomes sortOrder. Run it inside a
 * `db.$transaction`. Rejects (writing nothing) when the config is not the org's or an id belongs
 * to another config.
 */
export async function replaceCharityPartners(
	args: { organizationId: string; configId: string; charities: CharityPartnerWrite[] },
	client: CharityConfigClient = db,
): Promise<{ ok: true } | { ok: false; reason: "not_found" | "invalid_charity" }> {
	const config = await client.charityConfig.findFirst({
		where: { id: args.configId, organizationId: args.organizationId },
		select: { id: true },
	});
	if (!config) return { ok: false, reason: "not_found" };
	const existing = new Set(
		(
			await client.charity.findMany({
				where: { charityConfigId: config.id },
				select: { id: true },
			})
		).map((r) => r.id),
	);
	const keep = args.charities.flatMap((c) => (c.id ? [c.id] : []));
	if (keep.some((id) => !existing.has(id)) || new Set(keep).size !== keep.length)
		return { ok: false, reason: "invalid_charity" };
	await client.charity.deleteMany({ where: { charityConfigId: config.id, id: { notIn: keep } } });
	for (const [sortOrder, { id, ...c }] of args.charities.entries()) {
		if (id)
			await client.charity.updateMany({
				where: { id, charityConfigId: config.id },
				data: { ...c, sortOrder },
			});
		else await client.charity.create({ data: { ...c, sortOrder, charityConfigId: config.id } });
	}
	return { ok: true };
}

export async function endCharityConfig(
	args: { organizationId: string; configId: string; endedAt: Date },
	client: CharityConfigClient = db,
): Promise<boolean> {
	const result = await client.charityConfig.updateMany({
		where: { id: args.configId, organizationId: args.organizationId, endedAt: null },
		data: { endedAt: args.endedAt },
	});
	return result.count === 1;
}

export async function setCharityRevenue(args: {
	configId: string;
	stripeRevenueCents: number;
	syncedAt: Date;
}): Promise<void> {
	await db.charityConfig.update({
		where: { id: args.configId },
		data: { stripeRevenueCents: args.stripeRevenueCents, revenueSyncedAt: args.syncedAt },
	});
}
