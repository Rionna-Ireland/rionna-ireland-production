import { config } from "@config";
import { WireframeMembership } from "@home/components/WireframeMembership";
import { PatternMosaic } from "@repo/ui/components/pattern/PatternMosaic";
import { pickItems } from "@shared/components/faq-items";
import { MembershipCard } from "@shared/components/MembershipCard";
import { MembershipFaq } from "@shared/components/MembershipFaq";
import { MaskedText } from "@shared/components/motion/MaskedText";
import { Reveal } from "@shared/components/motion/Reveal";
import { getWebsiteContent } from "@shared/lib/website";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
	const { locale } = await props.params;
	const t = await getTranslations({ locale, namespace: "membership.meta" });
	return {
		title: t("title"),
		description: t("description"),
	};
}

const FAQ_KEYS = [
	"newcomers",
	"ownHorse",
	"prizeMoney",
	"charity",
	"horseCare",
	"visits",
	"cancel",
] as const;

export default async function MembershipPage(props: { params: Promise<{ locale: string }> }) {
	const { locale } = await props.params;
	setRequestLocale(locale);

	if (config.wireframeMode) {
		return <WireframeMembership />;
	}

	const [t, { content }] = await Promise.all([
		getTranslations({ locale, namespace: "membership" }),
		getWebsiteContent(),
	]);
	const { membership } = content;
	const faq = pickItems(membership.faq, () =>
		FAQ_KEYS.map((key) => ({
			question: t(`faq.items.${key}.question`),
			answer: t(`faq.items.${key}.answer`),
		})),
	);

	return (
		<div>
			<section
				data-nav-tone="dark"
				className="grain bg-plum text-white relative isolate overflow-hidden"
			>
				<PatternMosaic
					colourway="plum"
					columns={4}
					rows={10}
					className="lg:block inset-y-0 right-0 absolute hidden w-[28%] opacity-70"
				/>
				<PatternMosaic
					colourway="plum"
					columns={12}
					rows={1}
					className="lg:hidden bottom-0 inset-x-0 absolute opacity-70"
				/>
				<div className="gap-6 pt-40 pb-28 lg:pb-32 relative container flex flex-col items-start">
					<MaskedText
						immediate
						as="h1"
						text={t("title")}
						className="font-display text-[clamp(3.25rem,8vw,7rem)] leading-[1.15] tracking-[-0.02em] text-balance"
					/>
					<Reveal immediate delayMs={200}>
						<p className="max-w-xl text-lg text-white/80">{t("description")}</p>
					</Reveal>
				</div>
			</section>

			<section className="py-16 md:py-24 bg-cream">
				<div className="gap-12 lg:flex-row lg:gap-20 container flex flex-col">
					<div className="lg:w-5/12 lg:self-start lg:sticky lg:top-28 shrink-0">
						<MembershipCard />
					</div>
					<div id="faq" data-nav-tone="light" className="lg:w-7/12 scroll-mt-28">
						<MembershipFaq items={faq} title={t("faq.title")} />
					</div>
				</div>
			</section>
		</div>
	);
}
