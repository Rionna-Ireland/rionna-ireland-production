// @vitest-environment jsdom
import Cookies from "js-cookie";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCookieConsent } from "../hooks/cookie-consent";
import { ConsentBanner } from "./ConsentBanner";
import { ConsentProvider } from "./ConsentProvider";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

function Consented() {
	return <output>{String(useCookieConsent().userHasConsented)}</output>;
}

let root: Root;

// Also stands in for a reload: a fresh root, seeded from a stored answer.
async function load(initialConsent?: boolean) {
	document.body.innerHTML = "<div></div>";
	root = createRoot(document.body.firstElementChild as Element);
	await act(async () =>
		root.render(
			<ConsentProvider initialConsent={initialConsent}>
				<ConsentBanner />
				<Consented />
			</ConsentProvider>,
		),
	);
}

const banner = () => document.querySelector(".consent-banner");
const consented = () => document.querySelector("output")?.textContent;
const click = (label: string) =>
	act(async () =>
		[...document.querySelectorAll("button")]
			.find((button) => button.textContent === `common.consent.${label}`)
			?.click(),
	);

describe("ConsentBanner", () => {
	beforeEach(() => vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true));
	afterEach(async () => {
		await act(async () => root.unmount());
		Cookies.remove("consent");
		vi.unstubAllGlobals();
	});

	it("shows, without consent, until the visitor answers", async () => {
		await load();
		expect(banner()).not.toBeNull();
		expect(consented()).toBe("false");
	});

	it.each([
		["decline", false],
		["allow", true],
	])("closes on %s and stays closed when reloaded", async (label, answer) => {
		await load();
		await click(label);
		expect(banner()).toBeNull();
		expect(consented()).toBe(String(answer));
		expect(Cookies.get("consent")).toBe(String(answer));

		await act(async () => root.unmount());
		await load(answer);
		expect(banner()).toBeNull();
		expect(consented()).toBe(String(answer));
	});
});
