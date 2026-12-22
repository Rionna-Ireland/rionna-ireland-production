"use client";

import Cookies from "js-cookie";
import { createContext, useState } from "react";

export const ConsentContext = createContext<{
	userHasConsented: boolean;
	userHasAnswered: boolean;
	allowCookies: () => void;
	declineCookies: () => void;
}>({
	userHasConsented: false,
	userHasAnswered: false,
	allowCookies: () => {},
	declineCookies: () => {},
});

export function ConsentProvider({
	children,
	initialConsent,
}: {
	children: React.ReactNode;
	/** Undefined until the visitor has answered. */
	initialConsent?: boolean;
}) {
	const [consent, setConsent] = useState(initialConsent);

	const allowCookies = () => {
		Cookies.set("consent", "true", { expires: 30 });
		setConsent(true);
	};

	const declineCookies = () => {
		Cookies.set("consent", "false", { expires: 30 });
		setConsent(false);
	};

	return (
		<ConsentContext.Provider
			value={{
				userHasConsented: consent === true,
				userHasAnswered: consent !== undefined,
				allowCookies,
				declineCookies,
			}}
		>
			{children}
		</ConsentContext.Provider>
	);
}
