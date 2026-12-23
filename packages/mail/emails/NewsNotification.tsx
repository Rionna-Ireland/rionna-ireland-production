import { Img, Link } from "@react-email/components";
import React from "react";
import { createTranslator } from "use-intl/core";

import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function NewsNotification({
	title,
	subtitle,
	featuredImageUrl,
	postUrl,
	clubName,
	unsubscribeUrl,
	locale,
	translations,
}: {
	title: string;
	subtitle?: string | null;
	featuredImageUrl?: string | null;
	postUrl: string;
	clubName: string;
	unsubscribeUrl: string;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.newsNotification, common: translations.common },
	});

	return (
		<Wrapper
			preview={subtitle || t("preview", { clubName })}
			headline={title}
			footer={t.rich("footer", {
				clubName,
				unsubscribe: (chunks) => (
					<Link href={unsubscribeUrl} className="text-ink-variant underline">
						{chunks}
					</Link>
				),
			})}
			needHelp={t("common.needHelp")}
		>
			{featuredImageUrl ? (
				<Img
					src={featuredImageUrl}
					alt=""
					width="552"
					className="mb-[16px] block h-auto w-full rounded-[8px]"
				/>
			) : null}
			{subtitle ? <Paragraph>{subtitle}</Paragraph> : null}
			<PrimaryButton href={postUrl}>{t("cta")}</PrimaryButton>
		</Wrapper>
	);
}

NewsNotification.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	title: "A golden morning on the gallops",
	subtitle: "Watch the fillies stretch out before the weekend.",
	featuredImageUrl: null,
	postUrl: "https://app.rionna.com/news/golden-morning",
	clubName: "Rionna",
	unsubscribeUrl: "https://app.rionna.com/unsubscribe?token=abc123",
};

export default NewsNotification;
