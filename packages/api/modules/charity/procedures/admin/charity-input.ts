import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const httpUrl = (max: number) =>
	z
		.string()
		.trim()
		.url()
		.max(max)
		.refine((v) => /^https?:\/\//i.test(v), "Must be an http(s) URL")
		.optional()
		.nullable();

/** One partner. `id` is present for an existing row and must belong to the org's current config. */
export const charityPartnerInput = z.object({
	id: z.string().optional(),
	name: z.string().trim().min(1).max(120),
	description: optionalText(1000),
	url: httpUrl(2048),
	logoUrl: httpUrl(2048),
	active: z.boolean(),
});

export const charityWriteInput = z.object({
	organizationId: z.string(),
	// Array order is the display order. The single name/description/website/logo fields no longer
	// exist here: the config's copies are derived from the first active partner.
	charities: z
		.array(charityPartnerInput)
		.min(1)
		.max(12)
		.refine((list) => list.some((c) => c.active), "At least one charity must be active"),
	percentage: z.number().min(0).max(100).multipleOf(0.01),
	startDate: z.string().datetime(),
	goalCents: z.number().int().min(0).optional().nullable(),
	manualOverrideCents: z.number().int().min(0).optional().nullable(),
	pollId: z.string().optional().nullable(),
});
export type CharityWriteInput = z.infer<typeof charityWriteInput>;

export function toCharityWriteData(input: Omit<CharityWriteInput, "organizationId">) {
	const nullIfEmpty = (v: string | null | undefined) => (v ? v : null);
	const charities = input.charities.map((c) => ({
		...(c.id ? { id: c.id } : {}),
		name: c.name,
		description: nullIfEmpty(c.description),
		url: nullIfEmpty(c.url),
		logoUrl: nullIfEmpty(c.logoUrl),
		active: c.active,
	}));
	// Zod guarantees an active one; the config's columns mirror it.
	const first = charities.find((c) => c.active) ?? charities[0];
	return {
		charities,
		config: {
			charityName: first.name,
			description: first.description ?? "",
			logoUrl: first.logoUrl,
			websiteUrl: first.url,
			percentage: input.percentage,
			startDate: new Date(input.startDate),
			goalCents: input.goalCents ?? null,
			manualOverrideCents: input.manualOverrideCents ?? null,
			pollId: nullIfEmpty(input.pollId),
		},
	};
}
