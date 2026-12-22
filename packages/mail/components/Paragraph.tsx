import { Text } from "@react-email/components";
import React, { type PropsWithChildren } from "react";

export default function Paragraph({ children }: PropsWithChildren) {
	return (
		<Text className="mt-0 text-ink mb-[12px] font-sans text-[15px] leading-[24px]">
			{children}
		</Text>
	);
}
