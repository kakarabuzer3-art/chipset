# Lithography Physics — Concept Notes

## The one law that runs everything

Resolution (smallest printable feature):

```text
CD = k1 · λ / NA
```

- `λ` wavelength: EUV 13.5 nm, DUV 193 nm
- `NA` numerical aperture: EUV 0.33, High-NA EUV 0.55, immersion DUV 0.93
- `k1` process factor: physical limit ≈ 0.25, practical ≈ 0.3–0.4

Example: EUV, k1 = 0.3, NA = 0.33 → CD ≈ 12.3 nm.
High-NA: k1 = 0.3, NA = 0.55 → CD ≈ 7.4 nm.

## Why EUV is hard

- Air absorbs 13.5 nm light → the whole optical path is vacuum.
- Glass absorbs EUV → no lenses; only multilayer mirrors (Mo/Si stacks).
- The source is a tin-droplet plasma hit by a CO2 laser, ~50,000 times/second.
- The mask is reflective, not transparent, and the pattern is shrunk 4×.

## Depth of focus

```text
DOF ≈ 0.5 · λ / NA²
```

Higher NA prints smaller features but shrinks the focus window, so wafer
flatness and stage control get harder. This trade-off is the daily fight
inside a scanner.

## Dose and throughput

Exposure dose (mJ/cm²) trades pattern quality against speed: more dose needs
more source power or more time per wafer. Public NXE-class figures are roughly
160–220 wafers/hour depending on dose; the calculator in this repo is an
educational estimate anchored to that range, not a machine specification.

## Overlay

Each new layer must land on the previous layers within ~1–2 nm. Alignment
marks, interferometers and stage control exist for this single purpose.

## Honest labels

- Measured: taken from a real machine or published specification.
- Estimated: calculated from a stated model (like the throughput estimate).
- Simulated: output of this educational model, not to scale.
