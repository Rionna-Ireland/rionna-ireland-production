import { PatternMosaic } from "@repo/ui/components/pattern/PatternMosaic";
import { MembershipCard } from "@shared/components/MembershipCard";
import { MaskedText } from "@shared/components/motion/MaskedText";
import { Reveal } from "@shared/components/motion/Reveal";
import { getTranslations } from "next-intl/server";

export async function FinalCtaSection() {
	const t = await getTranslations("home.finalCta");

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
			<div className="gap-12 py-20 md:py-28 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:items-center relative container grid">
				<div className="gap-6 flex flex-col">
					<MaskedText
						as="h2"
						text={t("title")}
						className="font-display text-[clamp(2.75rem,7vw,6rem)] leading-[1.15] tracking-[-0.02em] text-balance"
					/>
					<Reveal delayMs={200}>
						<p className="max-w-lg text-lg text-white/80">{t("description")}</p>
					</Reveal>
				</div>
				<MembershipCard as="h3" limit={4} ctaText={t("cta")} />
			</div>
		</section>
	);
}
