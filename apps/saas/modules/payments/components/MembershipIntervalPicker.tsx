"use client";

import { config as paymentsConfig } from "@repo/payments/config";
import { cn } from "@repo/ui";
import { useTranslations } from "next-intl";

export type MembershipInterval = "month" | "year";

function membershipAmount(interval: MembershipInterval): number | undefined {
	const plan = paymentsConfig.plans.membership;
	if (!plan || !("prices" in plan)) return undefined;
	return plan.prices.find((price) => price.type === "subscription" && price.interval === interval)
		?.amount;
}

/** S17-11: Monthly / Annual choice for the membership checkout. Hidden if only one price exists. */
export function MembershipIntervalPicker({
	value,
	onChange,
}: {
	value: MembershipInterval;
	onChange: (value: MembershipInterval) => void;
}) {
	const t = useTranslations("pricing.membershipInterval");
	const month = membershipAmount("month");
	const year = membershipAmount("year");
	if (month === undefined || year === undefined) return null;
	const saving = month * 12 - year;

	const options = [
		{ id: "month" as const, label: t("monthly"), price: t("perMonth", { amount: month }) },
		{
			id: "year" as const,
			label: t("annual"),
			price: t("perYear", { amount: year }),
			note: saving > 0 ? t("save", { amount: saving }) : undefined,
		},
	];

	return (
		<fieldset>
			<legend className="sr-only">{t("legend")}</legend>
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
