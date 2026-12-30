export type OverlayVerdict = "PASS" | "WARN" | "FAIL";

export type OverlayResult = {
  /** Total overlay vector magnitude in nm. */
  overlayNm: number;
  /** How much landing margin is left on the tightest side, nm. Negative = via hangs off the pad. */
  marginNm: number;
  /** Approximate via-on-pad overlap area, percent. */
  overlapPct: number;
  /** Printed line width after dose error, nm (simplified sensitivity model). */
  printedCdNm: number;
  verdict: OverlayVerdict;
  simple: string;
};

/**
 * Educational overlay model.
 * A via (small vertical plug) must land on the pad below it.
 * Landing margin per side = (pad - via) / 2. Overlay shift eats that margin.
 * Dose error changes printed CD with a simplified sensitivity of 0.5:
 * +10% dose -> about -5% CD for a positive-tone resist line.
 * Labelled estimate, not a scanner specification.
 */
export function overlayResult(
  overlayXNm: number,
  overlayYNm: number,
  padNm: number,
  viaNm: number,
  doseErrorPct: number,
  targetCdNm: number
): OverlayResult {
  const overlayNm = Math.hypot(overlayXNm, overlayYNm);
  const marginNm = (padNm - viaNm) / 2 - overlayNm;

  // Circle-circle overlap approximation via the margin ratio.
  const ratio = Math.max(0, Math.min(1, 1 - overlayNm / Math.max(padNm, 1)));
  const overlapPct = Math.round(ratio * ratio * 100);

  const printedCdNm = targetCdNm * (1 - 0.5 * (doseErrorPct / 100));

  let verdict: OverlayVerdict;
  let simple: string;
  if (marginNm >= 2) {
    verdict = "PASS";
    simple = "Via lands safely on the pad. This layer connects, chip works.";
  } else if (marginNm >= 0) {
    verdict = "WARN";
    simple = "Via barely lands. Resistance rises, some chips will fail. Tighten alignment.";
  } else {
    verdict = "FAIL";
    simple = "Via misses the pad. Open circuit — this chip is dead. Overlay must improve.";
  }

  return { overlayNm, marginNm, overlapPct, printedCdNm, verdict, simple };
}

/** Root-sum-square overlay budget from independent error sources, nm. */
export function overlayBudgetNm(stageNm: number, lensNm: number, maskNm: number, waferNm: number): number {
  return Math.sqrt(stageNm ** 2 + lensNm ** 2 + maskNm ** 2 + waferNm ** 2);
}
