/** Why a horse that ran has no finishing position, keyed by the provider's result code. */
const OUTCOME_TEXT: Record<string, string> = {
	PU: "was pulled up",
	F: "fell",
	UR: "unseated rider",
	BD: "was brought down",
	SU: "slipped up",
	RO: "ran out",
	CO: "was carried out",
	REF: "refused",
	RR: "refused to race",
	LFT: "was left at the start",
	DSQ: "was disqualified",
};

/** "PU" -> "was pulled up" (follows the horse's name). Unknown code -> null. */
export function raceOutcomeText(code: string | null | undefined): string | null {
	return (code && OUTCOME_TEXT[code]) || null;
}

/** "PU" -> "pulled up" (stands alone in a results row). Unknown code -> null. */
export function raceOutcomeLabel(code: string | null | undefined): string | null {
	return raceOutcomeText(code)?.replace(/^was /, "") ?? null;
}
