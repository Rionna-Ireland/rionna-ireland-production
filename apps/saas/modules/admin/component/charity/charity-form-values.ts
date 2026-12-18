/** S12-01 Task 8 — pure, framework-free mapping for the charity admin form. */
import { z } from "zod";

const euroString = z.string().regex(/^(\d+(\.\d{1,2})?)?$/, "Enter an amount like 1200 or 1200.50");

const httpUrlOrBlank = z
	.string()
	.url()
	.refine((v) => /^https?:\/\//i.test(v))
	.or(z.literal(""));

export const charityPartnerSchema = z.object({
	id: z.string().optional(),
	name: z.string().trim().min(1).max(120),
	description: z.string().max(1000),
	url: httpUrlOrBlank,
	logoUrl: z.string(),
	active: z.boolean(),
});
export type CharityPartnerValues = z.infer<typeof charityPartnerSchema>;

export const EMPTY_PARTNER: CharityPartnerValues = {
	name: "",
	description: "",
	url: "",
	logoUrl: "",
	active: true,
};

export const charityFormSchema = z.object({
	// The one place partner details are edited; array order is the display order.
	charities: z
		.array(charityPartnerSchema)
		.min(1)
		.max(12)
		.refine((list) => list.some((c) => c.active), "At least one charity must be active"),
	percentage: z.number().min(0).max(100).multipleOf(0.01),
	startDate: z.string().min(1), // yyyy-mm-dd
	goalEuro: euroString,
	overrideEuro: euroString,
	pollId: z.string(),
});
export type CharityFormValues = z.infer<typeof charityFormSchema>;

export const EMPTY_CHARITY_FORM: CharityFormValues = {
	charities: [EMPTY_PARTNER],
	percentage: 5,
	startDate: new Date().toISOString().slice(0, 10),
	goalEuro: "",
	overrideEuro: "",
	pollId: "",
};

interface CharityRowLike {
	charityName: string;
	description: string;
	logoUrl: string | null;
	websiteUrl: string | null;
	charities?: {
		id: string;
		name: string;
		description: string | null;
		url: string | null;
		logoUrl: string | null;
		active: boolean;
	}[];
	percentage: number | string | { toNumber(): number };
	startDate: Date | string;
	goalCents: number | null;
	manualOverrideCents: number | null;
	pollId: string | null;
}

function percentageToNumber(v: CharityRowLike["percentage"]): number {
	if (typeof v === "number") return v;
	if (typeof v === "string") return Number(v);
	return v.toNumber();
}

const centsToEuroString = (cents: number | null) =>
	cents === null ? "" : (cents / 100).toString();
const euroStringToCents = (v: string): number | null =>
	v.trim() === "" ? null : Math.round(Number(v) * 100);
const nullIfBlank = (v: string) => (v.trim() ? v.trim() : null);

export function toCharityFormValues(config: CharityRowLike): CharityFormValues {
	// A config with no partner rows (pre-migration data) shows its own fields as the one partner.
	const rows = config.charities?.length
		? config.charities
		: [
				{
					id: undefined,
					name: config.charityName,
					description: config.description,
					url: config.websiteUrl,
					logoUrl: config.logoUrl,
					active: true,
				},
			];
	return {
		charities: rows.map((c) => ({
			id: c.id,
			name: c.name,
			description: c.description ?? "",
			url: c.url ?? "",
			logoUrl: c.logoUrl ?? "",
			active: c.active,
		})),
		percentage: percentageToNumber(config.percentage),
		startDate: new Date(config.startDate).toISOString().slice(0, 10),
		goalEuro: centsToEuroString(config.goalCents),
		overrideEuro: centsToEuroString(config.manualOverrideCents),
		pollId: config.pollId ?? "",
	};
}

export function toCharityPayload(values: CharityFormValues) {
	return {
		charities: values.charities.map((c) => ({
			...(c.id ? { id: c.id } : {}),
			name: c.name,
			description: nullIfBlank(c.description),
			url: nullIfBlank(c.url),
			logoUrl: nullIfBlank(c.logoUrl),
			active: c.active,
		})),
		percentage: values.percentage,
		startDate: `${values.startDate}T00:00:00.000Z`,
		goalCents: euroStringToCents(values.goalEuro),
		manualOverrideCents: euroStringToCents(values.overrideEuro),
		pollId: nullIfBlank(values.pollId),
	};
}

export function formatEuro(cents: number): string {
	return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
		cents / 100,
	);
}
