"use client";

import { type CSSProperties, type ElementType, useRef } from "react";

import { useInView } from "../pattern/useInView";

const NO_REF = { current: null };

export function splitWords(text: string): string[] {
	return text.split(/\s+/).filter(Boolean);
}

/**
 * Words slide up out of a mask, staggered by --step-rise. Plays when a `Reveal`
 * ancestor (or this element) carries `data-revealed`; the CSS is in tooling/tailwind/v2.css.
 */
export function MaskedText({
	as: Tag = "span",
	text,
	className,
	delayMs = 0,
	immediate,
	style,
}: {
	as?: ElementType;
	text: string;
	className?: string;
	delayMs?: number;
	/** Above the fold: page-time word animation (`.ch-title`) instead of the observer reveal. */
	immediate?: boolean;
	style?: CSSProperties;
}) {
	const ref = useRef<HTMLElement>(null);
	// Immediate (above the fold) animates on page time; no observer needed.
	const revealed = useInView(immediate ? NO_REF : ref);
	return (
		<Tag
			ref={ref}
			className={immediate ? `ch-title ${className ?? ""}`.trim() : className}
			data-revealed={!immediate && revealed ? "" : undefined}
			style={{ "--reveal-delay": `${delayMs}ms`, ...style } as CSSProperties}
		>
			{splitWords(text).map((word, i) => (
				<span key={`${i}:${word}`}>
					{i > 0 && " "}
					<span className="mask-word" style={{ "--i": i } as CSSProperties}>
						<span>{word}</span>
					</span>
				</span>
			))}
		</Tag>
	);
}
