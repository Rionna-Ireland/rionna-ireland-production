import { LocaleLink } from "@i18n/routing";
import { PatternMosaic } from "@repo/ui/components/pattern/PatternMosaic";
import { CurrencySwitch } from "@shared/components/CurrencySwitch";
import { pickItems } from "@shared/components/faq-items";
import { JoinCtaLink } from "@shared/components/JoinCtaLink";
import { InViewStage } from "@shared/components/motion/InViewStage";
import { v2Button } from "@shared/components/ui/v2";
import { annualSaving } from "@shared/lib/annual-saving";
import { getVisitorCurrency, pickPrices } from "@shared/lib/currency";
import { getSiteJoinCta, getWebsiteContent } from "@shared/lib/website";
import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

const FEATURE_KEYS = [
	"stables",
	"liveRaceData",
	"community",
	"pushAlerts",
	"trainerUpdates",
	"exclusiveNews",
	"access",
	"experiences",
] as const;

/** The sign-up card. `limit` shortens the list and links to the Membership page for the rest. */
export async function MembershipCard({
	as: Heading = "h2",
	limit,
	ctaText,
}: {
	as?: "h2" | "h3";
	limit?: number;
	ctaText?: string;
}) {
	const [t, tRoot, joinCta, { content }, currency] = await Promise.all([
		getTranslations("membership.plan"),
		getTranslations(),
		getSiteJoinCta(),
		getWebsiteContent(),
		getVisitorCurrency(),
	]);
	const { membership } = content;
	const { monthly: monthlyPrice, yearly: annualPrice } = pickPrices(currency, membership, {
		price: t("price"),
		annualPrice: t("annualPrice"),
		priceUk: t("priceUk"),
		annualPriceUk: t("annualPriceUk"),
	});
	const saving = annualPrice ? annualSaving(monthlyPrice, annualPrice) : null;

	const inclusions = pickItems(membership.inclusions, () =>
		FEATURE_KEYS.map((key) => t(`features.${key}`)),
	);
	const shown = inclusions.slice(0, limit);

	return (
		<InViewStage className="ticket text-white">
			<div className="bg-welcome-navy relative isolate overflow-hidden rounded-lg">
				<div className="p-6 sm:p-8 md:p-10 gap-3 relative flex flex-col">
					<PatternMosaic
						colourway="navy"
						columns={2}
						rows={4}
						trigger="view"
						className="inset-y-0 right-0 w-20 md:w-28 absolute -z-10 opacity-20"
					/>
					<div className="gap-3 flex items-center justify-between">
						<Heading className="text-2xl font-display">{t("title")}</Heading>
						<CurrencySwitch value={currency} />
					</div>
					<dl
						className={`mt-3 border-white/15 divide-white/15 grid divide-x rounded-md border ${annualPrice ? "grid-cols-2" : ""}`}
					>
						<div className="gap-1 p-4 md:p-5 flex flex-col">
							<dt className="text-sm text-white/70">{t("monthly")}</dt>
							<dd className="font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-none">
								{monthlyPrice}
							</dd>
							<dd className="text-sm text-white/70">
								{membership.interval ?? t("interval")}
							</dd>
						</div>
						{annualPrice && (
							<div className="gap-1 p-4 md:p-5 flex flex-col">
								<dt className="text-sm text-white/70">{t("yearly")}</dt>
								<dd className="font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-none">
									{annualPrice}
								</dd>
								<dd className="text-sm text-white/70">{t("perYear")}</dd>
								{saving && (
									<dd className="mt-2 bg-lilac px-2 py-0.5 text-xs font-medium text-plum self-start rounded-full">
										{t("save", { amount: saving })}
									</dd>
								)}
							</div>
						)}
					</dl>
					<p className="text-sm text-white/60">{membership.note ?? t("priceNote")}</p>
				</div>
				<div className="p-6 sm:p-8 md:p-10 border-t border-[rgb(255_255_255/0.14)]">
					<ul className="gap-3 grid">
						{shown.map((item, i) => (
							<li key={`${item}-${i}`} className="gap-3 flex items-start">
								<svg
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									aria-hidden="true"
									className="draw-check mt-0.5 size-5 text-lilac shrink-0"
									style={{ "--i": i } as CSSProperties}
								>
									<path d="M4 12.5l5 5L20 6.5" pathLength={1} />
								</svg>
								<span className="text-white/90">{item}</span>
							</li>
						))}
					</ul>
					<div className="mt-8 gap-x-6 gap-y-4 flex flex-wrap items-center">
						<JoinCtaLink cta={joinCta} className={v2Button({ variant: "onDark" })}>
							{joinCta.labelKey ? tRoot(joinCta.labelKey) : (ctaText ?? t("cta"))}
							<ArrowRightIcon className="ticket-arrow ml-2 size-4" />
						</JoinCtaLink>
						{shown.length < inclusions.length && (
							<LocaleLink
								href="/membership"
								className="text-sm text-white/80 hover:text-white underline underline-offset-4"
							>
								{tRoot("home.finalCta.more")}
							</LocaleLink>
						)}
					</div>
				</div>
			</div>
		</InViewStage>
	);
}
