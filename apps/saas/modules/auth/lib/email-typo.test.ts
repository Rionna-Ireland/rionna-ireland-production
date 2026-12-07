import { describe, expect, it } from "vitest";

import { suggestEmail } from "./email-typo";

describe("suggestEmail", () => {
	it.each([
		["ann@gmial.com", "ann@gmail.com"],
		["ann@hotmal.com", "ann@hotmail.com"],
		["ann@outlok.com", "ann@outlook.com"],
		["ann@eircom.ner", "ann@eircom.net"],
		[" Ann@GMIAL.COM ", "Ann@gmail.com"],
	])("corrects %s", (input, expected) => {
		expect(suggestEmail(input)).toBe(expected);
	});

	it.each([
		"ann@gmail.com",
		"ann@GMAIL.COM",
		"ann@mail.com",
		"ann@email.com",
		"ann@ymail.com",
		"ann@gmx.com",
		"ann@aol.com",
		"ann@rionna.com",
		"ann@tcd.ie",
		"a@live.de",
		"a@live.it",
		"a@olive.ie",
		"a@yahoo.ca",
		"a@yahoo.ie",
		"ann",
		"ann@",
		"",
	])("gives no hint for %j", (input) => {
		expect(suggestEmail(input)).toBeNull();
	});
});
