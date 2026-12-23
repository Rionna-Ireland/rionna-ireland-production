import React from "react";
import { createTranslator } from "use-intl/core";

import FallbackLink from "../components/FallbackLink";
import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function ChangeEmail({
	url,
	newEmail,
	locale,
	translations,
}: {
	url: string;
	newEmail: string;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.changeEmail, common: translations.common },
	});

	return (
		<Wrapper
			preview={t("preview", { newEmail })}
			headline={t("headline", { newEmail })}
			footer={t("footer", { newEmail })}
			needHelp={t("common.needHelp")}
		>
			<Paragraph>{t("body", { newEmail })}</Paragraph>
			<PrimaryButton href={url}>{t("cta")}</PrimaryButton>
			<FallbackLink label={t("common.buttonNotWorking")} href={url} />
		</Wrapper>
	);
}

ChangeEmail.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	url: "https://app.rionna.com/example?token=abc123",
	newEmail: "sarah.new@example.com",
};

export default ChangeEmail;
