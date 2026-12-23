import React from "react";
import { createTranslator } from "use-intl/core";

import FallbackLink from "../components/FallbackLink";
import Paragraph from "../components/Paragraph";
import PrimaryButton from "../components/PrimaryButton";
import Wrapper from "../components/Wrapper";
import { defaultLocale, defaultTranslations } from "../lib/translations";
import type { BaseMailProps } from "../types";

export function Notification({
	title,
	message,
	link,
	locale,
	translations,
}: {
	title: string;
	message?: string;
	link?: string;
} & BaseMailProps) {
	const t = createTranslator({
		locale,
		messages: { ...translations.notification, common: translations.common },
	});

	return (
		<Wrapper
			preview={message ?? title}
			headline={title}
			footer={t("footer")}
			needHelp={t("common.needHelp")}
		>
			{message ? <Paragraph>{message}</Paragraph> : null}
			{link ? (
				<>
					<PrimaryButton href={link}>{t("cta")}</PrimaryButton>
					<FallbackLink label={t("common.buttonNotWorking")} href={link} />
				</>
			) : null}
		</Wrapper>
	);
}

Notification.PreviewProps = {
	locale: defaultLocale,
	translations: defaultTranslations,
	title: "New content report",
	message: 'Spam: "Win a free holiday, click here"',
	link: "https://app.rionna.com/admin/moderation",
};

export default Notification;
