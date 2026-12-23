import React from "react";
import { createTranslator } from "use-intl/core";

import FallbackLink from "../components/FallbackLink";
import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function OrganizationInvitation({
	url,
	organizationName,
	locale,
	translations,
}: {
	url: string;
	organizationName: string;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.organizationInvitation, common: translations.common },
	});

	return (
		<Wrapper
			preview={t("preview", { organizationName })}
			headline={t("headline", { organizationName })}
			footer={t("footer", { organizationName })}
			needHelp={t("common.needHelp")}
		>
			<Paragraph>{t("body", { organizationName })}</Paragraph>
			<PrimaryButton href={url}>{t("cta")}</PrimaryButton>
			<FallbackLink label={t("common.buttonNotWorking")} href={url} />
		</Wrapper>
	);
}

OrganizationInvitation.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	url: "https://app.rionna.com/example?token=abc123",
	organizationName: "Rionna",
};

export default OrganizationInvitation;
