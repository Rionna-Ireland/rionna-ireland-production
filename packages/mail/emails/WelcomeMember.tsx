import React from "react";
import { createTranslator } from "use-intl/core";

import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function WelcomeMember({
	memberName,
	clubName,
	iosUrl,
	androidUrl,
	locale,
	translations,
}: {
	memberName: string;
	clubName: string;
	iosUrl?: string | null;
	androidUrl?: string | null;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.welcomeMember, common: translations.common },
	});

	return (
		<Wrapper
			preview={t("preview")}
			headline={t("headline", { clubName })}
			footer={t("footer", { clubName })}
			needHelp={t("common.needHelp")}
		>
			<Paragraph>{t("intro", { memberName })}</Paragraph>
			<ol className="mt-0 text-ink mb-[12px] pl-[24px] font-sans text-[15px] leading-[24px]">
				<li className="mb-[6px]">{t("step1", { clubName })}</li>
				<li className="mb-[6px]">{t("step2")}</li>
				<li>{t("step3")}</li>
			</ol>
			{iosUrl ? <PrimaryButton href={iosUrl}>{t("ctaIos")}</PrimaryButton> : null}
			{androidUrl ? <PrimaryButton href={androidUrl}>{t("ctaAndroid")}</PrimaryButton> : null}
			{iosUrl || androidUrl ? null : <Paragraph>{t("ctaSoon")}</Paragraph>}
		</Wrapper>
	);
}

WelcomeMember.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	memberName: "Sarah",
	clubName: "Rionna",
	iosUrl: "https://apps.apple.com/app/rionna",
	androidUrl: "https://play.google.com/store/apps/details?id=com.rionna",
};

export default WelcomeMember;
