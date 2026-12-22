import React from "react";
import { createTranslator } from "use-intl/core";

import FallbackLink from "../components/FallbackLink";
import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function ForgotPassword({
	url,
	locale,
	translations,
}: {
	url: string;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.forgotPassword, common: translations.common },
	});

	return (
		<Wrapper
			preview={t("preview")}
			headline={t("headline")}
			footer={t("footer")}
			needHelp={t("common.needHelp")}
		>
			<Paragraph>{t("body")}</Paragraph>
			<PrimaryButton href={url}>{t("cta")}</PrimaryButton>
			<FallbackLink label={t("common.buttonNotWorking")} href={url} />
		</Wrapper>
	);
}

ForgotPassword.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	url: "https://app.rionna.com/example?token=abc123",
};

export default ForgotPassword;
