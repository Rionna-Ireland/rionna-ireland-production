import { config } from "../config";
import type { PaidPlan, PlanPrice } from "../types";
import { findPriceByPlanId, type PlanId, type RecurringInterval } from "./plans";

function allPrices() {
	return Object.entries(config.plans).flatMap(([planId, plan]) =>
		"prices" in plan
			? (plan as PaidPlan).prices.map((price) => ({ planId: planId as PlanId, price }))
			: [],
	);
}

export function getProviderPriceIdByPlanId(
	planId: PlanId,
	selection: {
		type: PlanPrice["type"];
		interval?: RecurringInterval;
		currency?: string;
	},
) {
	return findPriceByPlanId(planId, selection)?.priceId ?? null;
}

export function getPlanIdByProviderPriceId(priceId: string) {
	return getPlanPriceByProviderPriceId(priceId)?.planId ?? null;
}

export function getPlanPriceByProviderPriceId(priceId: string) {
	// Unset env price ids are undefined (or ""): never let them match anything.
	if (!priceId) {
		return null;
	}

	return allPrices().find((entry) => entry.price.priceId === priceId) ?? null;
}
