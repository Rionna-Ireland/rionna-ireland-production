import { Link, Text } from "@react-email/components";
import React from "react";

/** The plain link under the button, for clients that block or break buttons. */
export default function FallbackLink({ label, href }: { label: string; href: string }) {
	return (
		<Text className="mb-0 text-ink-variant mt-[24px] font-sans text-[13px] leading-[20px]">
			{label}
			<br />
			<Link href={href} className="text-ink-variant break-all underline">
				{href}
			</Link>
		</Text>
	);
}
