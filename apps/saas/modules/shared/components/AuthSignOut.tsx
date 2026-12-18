"use client";

import { useSession } from "@auth/hooks/use-session";
import { config } from "@config";
import { authClient } from "@repo/auth/client";
import { useTranslations } from "next-intl";

/** Auth screens a signed-in user can reach (/subscribe, /checkout-return, …) always offer a way out. */
export function AuthSignOut() {
	const t = useTranslations("auth");
	const { user } = useSession();

	if (!user) {
		return null;
	}

	const onSignOut = () =>
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					window.location.href = new URL(
						config.redirectAfterLogout,
						window.location.origin,
					).toString();
				},
			},
		});

	return (
		<p className="min-w-0 gap-x-2 flex flex-wrap items-baseline justify-end text-right font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
			<span className="min-w-0 tracking-normal truncate normal-case">
				{t("signedInAs", { email: user.email })}
			</span>
			<button
				type="button"
				onClick={onSignOut}
				className="underline underline-offset-4 hover:text-foreground"
			>
				{t("signOut")}
			</button>
		</p>
	);
}
