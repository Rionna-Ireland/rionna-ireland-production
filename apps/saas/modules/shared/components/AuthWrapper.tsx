import { config } from "@config";
import { cn } from "@repo/ui";
import { LogoMark } from "@repo/ui/components/logo";
import { PatternMosaic } from "@repo/ui/components/pattern/PatternMosaic";
import { useTranslations } from "next-intl";
import type { CSSProperties, PropsWithChildren } from "react";

import { AuthSignOut } from "./AuthSignOut";
import { LocaleSwitch } from "./LocaleSwitch";

function rise(delayMs: number): CSSProperties {
	return { "--d": `${delayMs}ms` } as CSSProperties;
}

/** Auth screens share the marketing waitlist look: mosaic left, plum panel right. */
export function AuthWrapper({
	children,
	contentClass,
}: PropsWithChildren<{ contentClass?: string }>) {
	const t = useTranslations("legal.footer");
	const base = config.marketingUrl ?? "";
	const links = [
		["/legal/privacy-policy", t("privacyPolicy")],
		["/legal/terms", t("termsAndConditions")],
		["/legal/cookie-policy", t("cookiePolicy")],
	] as const;
	return (
		<div className="theme-estate-night lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] grid min-h-svh bg-background text-foreground">
			<PatternMosaic className="lg:sticky lg:top-0 lg:grid lg:h-svh hidden bg-[#172741]" />

			<section className="wl-panel auth-panel relative isolate flex flex-col overflow-hidden">
				<LogoMark className="wl-mark pointer-events-none absolute bottom-[-6%] left-[-4%] -z-10 w-[108%] text-[#3A243C]" />

				<div className="px-6 pt-10 pb-10 sm:px-12 lg:px-16 xl:px-20 lg:pt-12 max-w-2xl gap-10 flex w-full flex-1 flex-col">
					<header
						className="wl-rise gap-4 flex items-center justify-between"
						style={rise(0)}
					>
						<a
							href={config.marketingUrl ?? "/"}
							className="gap-3 flex items-center"
							aria-label="Rionna"
						>
							<LogoMark className="h-7 w-auto text-[#CCA1D0]" />
							<span className="font-mono text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
								Rionna
							</span>
						</a>
						<div className="min-w-0 gap-3 flex items-center">
							<AuthSignOut />
							<LocaleSwitch />
						</div>
					</header>

					<main className="wl-rise lg:my-auto" style={rise(150)}>
						<div className={cn("max-w-md w-full", contentClass)}>{children}</div>
					</main>

					<footer
						className="wl-rise gap-x-6 gap-y-3 flex flex-wrap font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
						style={rise(300)}
					>
						{links.map(([path, label]) => (
							<a key={path} href={`${base}${path}`} className="hover:text-foreground">
								{label}
							</a>
						))}
					</footer>
				</div>
			</section>
		</div>
	);
}
