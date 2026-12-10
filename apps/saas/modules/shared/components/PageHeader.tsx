"use client";

import { cn } from "@repo/ui";
import { MaskedText } from "@repo/ui/components/motion/MaskedText";
import { Reveal } from "@repo/ui/components/motion/Reveal";

export function PageHeader({
	title,
	subtitle,
	className,
}: {
	title: string;
	subtitle?: string;
	className?: string;
}) {
	return (
		<div className={cn("mb-8", className)}>
			<MaskedText immediate as="h2" text={title} className="type-display-md" />
			{subtitle && (
				<Reveal immediate as="p" delayMs={200} className="mt-1 text-ink-variant">
					{subtitle}
				</Reveal>
			)}
		</div>
	);
}
