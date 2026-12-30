export type ChipLayer = {
  id: string;
  name: string;
  material: string;
  thickness: string;
  simple: string;
  litho: string;
  color: string;
};

/** Bottom-to-top layer stack of a simplified CMOS chip. Educational, not a real PDK stack. */
export const CHIP_LAYERS: ChipLayer[] = [
  { id: "substrate", name: "Silicon substrate", material: "Si wafer", thickness: "775 µm wafer", simple: "The foundation. Everything is built on this polished silicon disc.", litho: "Starting material — no pattern yet.", color: "#9db8d9" },
  { id: "sti", name: "Isolation (STI)", material: "SiO₂ oxide", thickness: "~300 nm", simple: "Oxide walls that keep neighbouring transistors electrically separate.", litho: "Litho + etch trenches, fill with oxide, polish flat (CMP).", color: "#5b7fa6" },
  { id: "gate", name: "Gate", material: "Metal / poly-Si", thickness: "~50–100 nm", simple: "The transistor switch. Gate length is the famous 'node' size people quote.", litho: "The most critical EUV layer — smallest features on the chip.", color: "#f2b544" },
  { id: "contact", name: "Contacts", material: "Tungsten (W)", thickness: "~60 nm", simple: "Tiny plugs connecting transistors up to the wiring layers.", litho: "Litho prints millions of contact holes, metal fills them.", color: "#c9d6ea" },
  { id: "metal1", name: "Metal 1", material: "Copper (Cu)", thickness: "~60 nm", simple: "First wiring layer. Local connections between nearby transistors.", litho: "Damascene: etch trenches in dielectric, fill with copper, polish.", color: "#e08a4c" },
  { id: "via1", name: "Via 1", material: "Copper (Cu)", thickness: "~60 nm", simple: "Vertical elevators connecting Metal 1 to Metal 2.", litho: "Overlay to the layer below must stay within ~1–2 nm.", color: "#b96a35" },
  { id: "metal2", name: "Metal 2+", material: "Copper (Cu)", thickness: "60–500 nm", simple: "Upper wiring: longer routes, power delivery. Real chips stack 10–15+ metal layers.", litho: "Same 7 steps repeated for every single layer.", color: "#38e1ff" },
  { id: "passivation", name: "Passivation + pads", material: "SiN / Al pads", thickness: "~1 µm", simple: "Protective skin on top, with openings where bond wires or bumps connect.", litho: "Final litho opens the pads. Then the wafer is diced into chips.", color: "#3ddc97" },
];

/** Poisson yield model: Y = exp(-D0 * A). D0 in defects/cm², A in cm². */
export function poissonYield(defectDensityPerCm2: number, dieAreaCm2: number): number {
  return Math.exp(-defectDensityPerCm2 * dieAreaCm2);
}

/** Murphy yield model — assumes defects cluster, usually closer to real fabs. */
export function murphyYield(defectDensityPerCm2: number, dieAreaCm2: number): number {
  const x = defectDensityPerCm2 * dieAreaCm2;
  if (x === 0) return 1;
  return Math.pow((1 - Math.exp(-x)) / x, 2);
}

/**
 * Approximate gross dies per 300 mm wafer.
 * Standard formula: πr²/A − πd/√(2A), r = 150 mm, d = 300 mm, A in mm².
 */
export function diesPerWafer(dieAreaMm2: number): number {
  const r = 150;
  const d = 300;
  const gross = (Math.PI * r * r) / dieAreaMm2 - (Math.PI * d) / Math.sqrt(2 * dieAreaMm2);
  return Math.max(0, Math.floor(gross));
}
