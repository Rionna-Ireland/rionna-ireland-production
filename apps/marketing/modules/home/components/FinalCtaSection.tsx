import { PatternMosaic } from "@repo/ui/components/pattern/PatternMosaic";
import { JoinCtaLink } from "@shared/components/JoinCtaLink";
import { MaskedText } from "@shared/components/motion/MaskedText";
import { Reveal } from "@shared/components/motion/Reveal";
import { v2Button } from "@shared/components/ui/v2";
import { getVisitorCurrency, pickPrices } from "@shared/lib/currency";
import { getSiteJoinCta, getWebsiteContent } from "@shared/lib/website";
import { ArrowRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function FinalCtaSection() {
	const [t, tRoot, tPlan, { content }, joinCta, currency] = await Promise.all([
		getTranslations("home.finalCta"),
		getTranslations(),
		getTranslations("membership.plan"),
		getWebsiteContent(),
		getSiteJoinCta(),
		getVisitorCurrency(),
	]);
	const { interval, note } = content.membership;
	const { monthly: price } = pickPrices(currency, content.membership, {
		price: tPlan("price"),
		annualPrice: tPlan("annualPrice"),
		priceUk: tPlan("priceUk"),
		annualPriceUk: tPlan("annualPriceUk"),
	});

	return (
		<section
			data-nav-tone="dark"
			className="grain bg-plum text-white relative isolate overflow-hidden"
		>
			<div className="bg-card-plum-glow inset-0 absolute" />
			<PatternMosaic
				colourway="plum"
				columns={12}
				rows={1}
				trigger="view"
				className="relative"
			/>
			<div className="gap-10 py-20 md:py-28 md:grid-cols-[1.5fr_1fr] md:items-end relative container grid">
				<div className="gap-5 flex flex-col">
					<MaskedText
						as="h2"
						text={t("title")}
						className="font-display text-[clamp(2.75rem,7vw,6rem)] leading-[1.15] tracking-[-0.02em] text-balance"
					/>
				</div>
				<Reveal delayMs={200} className="gap-5 flex flex-col items-start">
					<p className="text-lg text-lilac-light">
						{price} {interval ?? tPlan("interval")}
						{note ? ` · ${note}` : ""}
					</p>
					<JoinCtaLink
						cta={joinCta}
						className={`group ${v2Button({ variant: "onDark" })}`}
					>
						{joinCta.labelKey ? tRoot(joinCta.labelKey) : t("cta")}
						<ArrowRightIcon className="ml-2 size-4 group-hover:translate-x-1 transition-transform duration-(--dur-hover)" />
					</JoinCtaLink>
				</Reveal>
			</div>
		</section>
	);
}
