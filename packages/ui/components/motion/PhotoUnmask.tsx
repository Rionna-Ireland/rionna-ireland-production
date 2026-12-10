import type { ReactNode } from "react";

import { cn } from "../../lib";

/**
 * A clip-path wipe that uncovers the photo. Pure CSS (tooling/tailwind/v2.css): scroll-driven
 * where view timelines exist, page-time for `immediate`; everywhere else (no JS,
 * Reduce Motion, older browsers) there is no clipped state, the photo is visible.
 */
export function PhotoUnmask({
	direction = "up",
	immediate,
	className,
	children,
}: {
	direction?: "up" | "down" | "left";
	immediate?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className={cn("unmask", `unmask-${direction}`, immediate && "unmask-now", className)}>
			{children}
		</div>
	);
}
