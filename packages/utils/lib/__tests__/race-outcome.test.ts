import { describe, expect, it } from "vitest";

import { raceOutcomeLabel, raceOutcomeText } from "../race-outcome";

describe("race outcome wording", () => {
	it.each([
		["UR", "unseated rider", "unseated rider"],
		["PU", "was pulled up", "pulled up"],
		["F", "fell", "fell"],
		["XYZ", null, null],
		[null, null, null],
		[undefined, null, null],
	])("%s", (code, text, label) => {
		expect(raceOutcomeText(code)).toBe(text);
		expect(raceOutcomeLabel(code)).toBe(label);
	});
});
