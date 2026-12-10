"use client";

import { type CSSProperties, type ElementType, type ReactNode, useRef } from "react";

import { cn } from "../../lib";
import { useInView } from "../pattern/useInView";

const NO_REF = { current: null };

/**
 * Rises 16px and fades in once on first view. Sets `data-revealed`; the hide-
 * before-reveal rule lives in tooling/tailwind/v2.css behind the scripting + no-reduced-
 * motion media query, so no-JS and Reduce Motion always see the content.
 */
export function Reveal({
	as: Tag = "div",
	className,
	delayMs,
	immediate,
	children,
}: {
	as?: ElementType;
	className?: string;
	delayMs?: number;
	/** Above the fold: page-time rise (`.ch-rise`) instead of the hydration-gated observer reveal. */
	immediate?: boolean;
	children: ReactNode;
}) {
	const ref = useRef<HTMLElement>(null);
	// Immediate (above the fold) animates on page time; no observer needed.
	const revealed = useInView(immediate ? NO_REF : ref);
	return (
		<Tag
			ref={ref}
			className={cn(immediate ? "ch-rise" : "reveal", className)}
			data-revealed={!immediate && revealed ? "" : undefined}
			style={delayMs ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties) : undefined}
		>
			{children}
		</Tag>
	);
}
