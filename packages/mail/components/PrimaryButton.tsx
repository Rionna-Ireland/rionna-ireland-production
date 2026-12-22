import { Button, Section } from "@react-email/components";
import React, { type PropsWithChildren } from "react";

export default function PrimaryButton({
	href,
	children,
}: PropsWithChildren<{
	href: string;
}>) {
	return (
		<Section className="mt-[12px]">
			<Button
				href={href}
				className="bg-ink font-semibold text-white rounded-[8px] px-[24px] py-[13px] font-sans text-[16px] leading-[20px]"
			>
				{children}
			</Button>
		</Section>
	);
}
