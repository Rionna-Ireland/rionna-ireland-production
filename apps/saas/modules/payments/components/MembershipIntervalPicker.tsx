"use client";

import { config as paymentsConfig } from "@repo/payments/config";
import { cn } from "@repo/ui";
import type { MembershipCurrency } from "@repo/utils";
import { useFormatter, useTranslations } from "next-intl";

import { membershipFormatOptions, yearlySaving } from "../lib/format-membership-price";
import { CurrencySwitch } from "./CurrencySwitch";

export type MembershipInterval = "month" | "year";

function membershipAmount(
	interval: MembershipInterval,
	currency: MembershipCurrency,
): number | undefined {
	const plan = paymentsConfig.plans.membership;
	if (!plan || !("prices" in plan)) return undefined;
	return plan.prices.find(
		(price) =>
			price.type === "subscription" &&
			price.interval === interval &&
			price.currency === currency,
	)?.amount;
}

/** S17-11: Monthly / Annual choice for the membership checkout. Hidden if only one price exists. */
export function MembershipIntervalPicker({
	value,
	onChange,
	currency,
	onCurrencyChange,
}: {
	value: MembershipInterval;
	onChange: (value: MembershipInterval) => void;
	currency: MembershipCurrency;
	onCurrencyChange: (value: MembershipCurrency) => void;
}) {
	const t = useTranslations("pricing.membershipInterval");
	const format = useFormatter();
	const month = membershipAmount("month", currency);
	const year = membershipAmount("year", currency);
	if (month === undefined || year === undefined) return null;
	const saving = yearlySaving(month, year);
	const money = (amount: number) =>
		format.number(amount, membershipFormatOptions(amount, currency));

	const options = [
		{
			id: "month" as const,
			label: t("monthly"),
			price: t("perMonth", { amount: money(month) }),
		},
		{
			id: "year" as const,
			label: t("annual"),
			price: t("perYear", { amount: money(year) }),
			note: saving > 0 ? t("save", { amount: money(saving) }) : undefined,
		},
	];

	return (
		<fieldset className="gap-2 flex flex-col">
			<legend className="sr-only">{t("legend")}</legend>
			<CurrencySwitch value={currency} onChange={onCurrencyChange} />
			<div className="gap-3 grid grid-cols-2">
				{options.map((option) => (
					<label
						key={option.id}
						className={cn(
							"press gap-1 p-4 flex cursor-pointer flex-col rounded-md border has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
							value === option.id
								? "border-accent bg-accent/10"
								: "border-border hover:border-foreground/40",
						)}
					>
						<input
							type="radio"
							name="membership-interval"
							value={option.id}
							checked={value === option.id}
							onChange={() => onChange(option.id)}
							className="sr-only"
						/>
						<span className="type-label text-muted-foreground">{option.label}</span>
						<span className="font-medium text-lg">{option.price}</span>
						{option.note && <span className="text-sm text-accent">{option.note}</span>}
					</label>
				))}
			</div>
		</fieldset>
	);
}
