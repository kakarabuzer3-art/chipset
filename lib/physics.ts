export type ProcessStep = {
  id: string;
  name: string;
  simple: string;
  physics: string;
  machine: string;
  parameter: string;
};

export const PROCESS_STEPS: ProcessStep[] = [
  {
    id: "deposit",
    name: "1. Deposit",
    simple: "A thin film is grown on the silicon wafer. This film will become wires or transistor parts.",
    physics: "Atoms arrive from a gas or plasma and stick to the surface. Film thickness is controlled in nanometres.",
    machine: "Deposition chamber (CVD / PVD), before the lithography scanner.",
    parameter: "Film: 5–100 nm",
  },
  {
    id: "resist",
    name: "2. Photoresist",
    simple: "A light-sensitive liquid is spun onto the wafer, like photo film for the chip pattern.",
    physics: "Spin coating spreads the resist by centrifugal force. A soft bake removes solvent.",
    machine: "Track system connected to the scanner.",
    parameter: "Resist: ~30–60 nm (EUV)",
  },
  {
    id: "align",
    name: "3. Mask Align",
    simple: "The mask (reticle) holding the chip pattern is aligned to the wafer with nanometre accuracy.",
    physics: "Alignment marks are measured optically. Overlay error must stay near 1–2 nm on advanced nodes.",
    machine: "Reticle stage + wafer stage, laser interferometers.",
    parameter: "Overlay target: ~1–2 nm",
  },
  {
    id: "expose",
    name: "4. EUV Exposure",
    simple: "Extreme ultraviolet light prints the mask pattern onto the resist, die by die, across the wafer.",
    physics: "EUV wavelength is 13.5 nm. Air absorbs EUV, so the whole light path runs in vacuum with mirrors, not glass lenses.",
    machine: "EUV source (tin plasma), illuminator mirrors, projection optics.",
    parameter: "λ = 13.5 nm · NA 0.33 / 0.55",
  },
  {
    id: "develop",
    name: "5. Develop",
    simple: "Developer liquid washes away the exposed (or unexposed) resist, revealing the printed pattern.",
    physics: "Exposure changes resist solubility. Development is a controlled chemical reaction with strict time and temperature.",
    machine: "Track developer module.",
    parameter: "CD control: sub-nm repeatability",
  },
  {
    id: "etch",
    name: "6. Etch",
    simple: "Plasma cuts the pattern from the resist into the film below. Now the pattern is real material.",
    physics: "Reactive ions remove exposed film. Selectivity means the film etches fast while the resist survives.",
    machine: "Plasma etch chamber.",
    parameter: "Anisotropic (vertical) etch",
  },
  {
    id: "strip",
    name: "7. Strip & Inspect",
    simple: "Leftover resist is removed, the wafer is cleaned and inspected. Then the next layer repeats everything.",
    physics: "A modern chip repeats lithography 50–100+ times, one layer at a time, each aligned to the last.",
    machine: "Ashing / wet clean + metrology and defect inspection.",
    parameter: "Layers per chip: 50–100+",
  },
];

/** Rayleigh resolution: CD = k1 * lambda / NA (nanometres). */
export function resolutionNm(k1: number, wavelengthNm: number, na: number): number {
  return (k1 * wavelengthNm) / na;
}

/** Approximate depth of focus: DOF = k2 * lambda / NA^2, k2 = 0.5 (nanometres). */
export function depthOfFocusNm(wavelengthNm: number, na: number): number {
  return (0.5 * wavelengthNm) / (na * na);
}

/**
 * Educational throughput estimate only.
 * Anchored near public NXE-class figures (~160-220 wafers/hour at typical dose);
 * higher dose needs more exposure time, so throughput falls.
 */
export function throughputEstimate(doseMjCm2: number): number {
  const base = 220 * (30 / Math.max(doseMjCm2, 10));
  return Math.max(40, Math.min(260, Math.round(base)));
}
