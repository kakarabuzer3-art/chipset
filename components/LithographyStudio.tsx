"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { PROCESS_STEPS, depthOfFocusNm, resolutionNm, throughputEstimate } from "@/lib/physics";
import { VERILOG_PRESETS, simulatePreset } from "@/lib/verilog";
import { CHIP_LAYERS, diesPerWafer, murphyYield, poissonYield } from "@/lib/yield";
import { overlayBudgetNm, overlayResult } from "@/lib/overlay";
import ChipLab from "@/components/ChipLab";
import MachineLab from "@/components/MachineLab";
import ChipInfo from "@/components/ChipInfo";

const Machine3D = dynamic(() => import("./Machine3D"), {
  ssr: false,
  loading: () => <div className="machine3d machine-loading">Loading 3D machine…</div>,
});

const GRID = 12;

function presetPattern(kind: "cpu" | "memory" | "clear"): boolean[] {
  const cells = new Array<boolean>(GRID * GRID).fill(false);
  if (kind === "clear") return cells;
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (kind === "cpu") {
        const core = r >= 3 && r <= 8 && c >= 3 && c <= 8 && (r === 3 || r === 8 || c === 3 || c === 8);
        const pin = (r === 0 || r === 11) && c % 2 === 0;
        const bus = r === 5 || c === 6;
        cells[r * GRID + c] = core || pin || (bus && r > 1 && r < 10 && c > 1 && c < 10);
      } else {
        cells[r * GRID + c] = r % 2 === 0 && c > 0 && c < 11;
      }
    }
  }
  return cells;
}

export default function LithographyStudio() {
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(true);
  const [autoRun, setAutoRun] = useState(false);
  const [pattern, setPattern] = useState<boolean[]>(() => presetPattern("cpu"));
  const [drawing, setDrawing] = useState<boolean | null>(null);

  const [wavelength, setWavelength] = useState(13.5);
  const [na, setNa] = useState(0.33);
  const [k1, setK1] = useState(0.3);
  const [dose, setDose] = useState(30);

  const [layerIndex, setLayerIndex] = useState(2);
  const [defectDensity, setDefectDensity] = useState(0.5);
  const [dieArea, setDieArea] = useState(100);
  const [waferCost, setWaferCost] = useState(10000);
  const [overlayX, setOverlayX] = useState(2);
  const [overlayY, setOverlayY] = useState(1);
  const [doseError, setDoseError] = useState(0);

  const [presetId, setPresetId] = useState(VERILOG_PRESETS[0].id);
  const [code, setCode] = useState(VERILOG_PRESETS[0].code);
  const [ran, setRan] = useState(false);
  const [copied, setCopied] = useState(false);

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!autoRun) return;
    timer.current = setInterval(() => setStep((s) => (s + 1) % PROCESS_STEPS.length), 2400);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [autoRun]);

  const current = PROCESS_STEPS[step];
  const coverage = useMemo(
    () => Math.round((pattern.filter(Boolean).length / pattern.length) * 100),
    [pattern]
  );
  const sim = useMemo(() => simulatePreset(presetId, code), [presetId, code]);
  const resolution = resolutionNm(k1, wavelength, na);
  const dof = depthOfFocusNm(wavelength, na);
  const throughput = throughputEstimate(dose);
  const layer = CHIP_LAYERS[layerIndex];
  const dieAreaCm2 = dieArea / 100;
  const yieldPoisson = poissonYield(defectDensity, dieAreaCm2);
  const yieldMurphy = murphyYield(defectDensity, dieAreaCm2);
  const grossDies = diesPerWafer(dieArea);
  const goodDies = Math.floor(grossDies * yieldMurphy);
  const costPerGoodDie = goodDies > 0 ? waferCost / goodDies : 0;
  // Deterministic wafer map: seeded pseudo-random so the picture is stable while sliding.
  const overlay = overlayResult(overlayX, overlayY, 40, 24, doseError, 24);
  const overlayBudget = overlayBudgetNm(1.2, 0.8, 0.6, 1.0);
  const waferMap = useMemo(() => {
    let seed = 1234567;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const cells: { x: number; y: number; good: boolean }[] = [];
    const side = Math.max(6, Math.min(18, Math.round(300 / Math.sqrt(dieArea))));
    for (let r = 0; r < side; r++) {
      for (let c = 0; c < side; c++) {
        const x = (c / (side - 1)) * 2 - 1;
        const y = (r / (side - 1)) * 2 - 1;
        if (Math.hypot(x, y) > 0.96) continue;
        cells.push({ x, y, good: rand() < yieldMurphy });
      }
    }
    return cells;
  }, [dieArea, yieldMurphy]);

  const paint = (index: number, value?: boolean) => {
    setPattern((prev) => {
      const next = [...prev];
      next[index] = value ?? !next[index];
      return next;
    });
  };

  const choosePreset = (id: string) => {
    const preset = VERILOG_PRESETS.find((p) => p.id === id) ?? VERILOG_PRESETS[0];
    setPresetId(preset.id);
    setCode(preset.code);
    setRan(false);
  };

  const downloadCode = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${presetId}.v`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Chipset home">
          <span className="brand-mark" aria-hidden="true" />
          CHIPSET
          <small>Lithography Machine</small>
        </a>
        <nav aria-label="Main">
          <a href="#basics">Chip Basics</a>
          <a href="#chip-lab">Chip Lab</a>
          <a href="#machine-lab">Machine Lab</a>
          <a href="#chip-info">Chip Info</a>
          <a href="#studio">3D Studio</a>
          <a href="#mask-lab">Mask Lab</a>
          <a href="#code-lab">Chip Code Lab</a>
          <a href="#physics">Physics</a>
          <a href="#layers">Layer Stack</a>
          <a href="#yield">Yield Lab</a>
          <a href="#overlay">Overlay Lab</a>
          <a href="#roadmap">Factory Roadmap</a>
        </nav>
        <a className="btn btn-primary btn-small" href="#studio">Run the machine</a>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">EUV lithography · chip design · honest simulator</p>
          <h1>Build the machine in code. Then design your own chip.</h1>
          <p className="lead">
            TSMC manufactures chips. ASML builds the EUV lithography machine TSMC uses.
            This studio lets you run that process step by step in 3D, draw your own mask,
            and write real Verilog chip code — the first honest step toward a chip of your own.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#basics">New here? Start with basics</a>
            <a className="btn btn-ghost" href="#studio">▶ Start exposure</a>
          </div>
          <dl className="hero-stats">
            <div><dt>13.5 nm</dt><dd>EUV wavelength</dd></div>
            <div><dt>0.33 / 0.55</dt><dd>Numerical aperture</dd></div>
            <div><dt>50–100+</dt><dd>Layers per chip</dd></div>
            <div><dt>300 mm</dt><dd>Silicon wafer</dd></div>
          </dl>
        </div>
        <aside className="hero-note" aria-label="Honest limit">
          <h2>Honest limit, first</h2>
          <p>
            Code alone cannot manufacture a physical chip or an EUV machine. What code <em>can</em> do —
            and what this repo is built for — is simulate the machine, design the chip (RTL → layout),
            and prepare a design a real foundry can fabricate.
          </p>
        </aside>
      </section>

      <section className="basics" id="basics" aria-labelledby="basics-heading">
        <div className="section-head">
          <h2 id="basics-heading">Chip Basics — Start Here, Zero Knowledge Needed</h2>
          <p>Only know the word “chip”? Perfect. Six small ideas, in order. Read top to bottom once, and the whole factory below will make sense.</p>
        </div>
        <ol className="basics-grid">
          <li>
            <strong>1. A chip is a tiny city of switches</strong>
            <p>Your phone thinks with a chip. Inside are billions of <em>transistors</em> — switches so small they turn on and off billions of times per second. On = 1, off = 0. Every photo, game and message is just those switches flipping.</p>
          </li>
          <li>
            <strong>2. It starts as sand</strong>
            <p>Sand is mostly silicon. Purified silicon is melted and grown into a crystal, then sliced into a round plate called a <em>wafer</em> (300 mm wide, like a dinner plate). Hundreds of chips are built on one wafer, then cut apart.</p>
          </li>
          <li>
            <strong>3. Taiwan makes the chips: TSMC</strong>
            <p>TSMC in Taiwan is the world’s biggest chip factory company. Apple and NVIDIA design chips, but TSMC manufactures most of the advanced ones. That is why the whole world watches Taiwan.</p>
          </li>
          <li>
            <strong>4. ASML makes the machine</strong>
            <p>TSMC does not build its most important machine. ASML in the Netherlands builds the <em>EUV lithography machine</em> — it prints the switch pattern onto the wafer using extreme ultraviolet light, like a camera printing a photo, but billions of times smaller.</p>
          </li>
          <li>
            <strong>5. Printing layer by layer</strong>
            <p>One print is not a chip. The wafer goes through print → develop → etch again and again, 50 to 100+ layers: switches at the bottom, wires above them, like floors of a building. Every layer must land exactly on the one below — that alignment is called <em>overlay</em>.</p>
          </li>
          <li>
            <strong>6. First design in code, then manufacture</strong>
            <p>Nobody draws billions of switches by hand. Engineers write the chip in code (Verilog), test it in simulation, and only then does a factory print it. That is exactly our path here: simulator first, chip code second, real fabrication last.</p>
          </li>
        </ol>
        <p className="lab-result">Your turn: scroll to the 3D Studio and press through the 7 steps. You already know the story — now watch the machine do it.</p>
      </section>

      <ChipInfo />

      <MachineLab />

      <ChipLab />

      <section className="studio" id="studio" aria-labelledby="studio-heading">
        <div className="section-head">
          <h2 id="studio-heading">3D Lithography Studio</h2>
          <p>One process, seven steps. Pick a step, watch the machine change. Drag the 3D view to orbit, scroll to zoom.</p>
        </div>

        <div className="studio-grid">
          <ol className="steps" aria-label="Process steps">
            {PROCESS_STEPS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={i === step ? "step active" : "step"}
                  aria-pressed={i === step}
                  onClick={() => { setStep(i); setAutoRun(false); }}
                >
                  <span>{s.name}</span>
                  <small>{s.parameter}</small>
                </button>
              </li>
            ))}
          </ol>

          <div className="machine-card">
            <Machine3D step={step} playing={playing} pattern={pattern} />
            <div className="machine-bar">
              <button type="button" className="btn btn-primary btn-small" onClick={() => setAutoRun((v) => !v)}>
                {autoRun ? "⏸ Stop auto-run" : "▶ Auto-run all 7 steps"}
              </button>
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setPlaying((v) => !v)}>
                {playing ? "Pause rotation" : "Resume rotation"}
              </button>
              <span className="machine-legend">EUV source · mask · projection optics · wafer stage</span>
            </div>
          </div>

          <article className="inspector" aria-live="polite">
            <p className="eyebrow">Now running</p>
            <h3>{current.name}</h3>
            <p className="inspector-simple">{current.simple}</p>
            <h4>The physics</h4>
            <p>{current.physics}</p>
            <h4>Machine part</h4>
            <p>{current.machine}</p>
            <p className="param-chip">{current.parameter}</p>
            <div className="progress" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={7} aria-label="Process progress">
              <span style={{ width: `${((step + 1) / PROCESS_STEPS.length) * 100}%` }} />
            </div>
            <p className="progress-label">Step {step + 1} of {PROCESS_STEPS.length} — one layer. A real chip repeats this for every layer.</p>
          </article>
        </div>
      </section>

      <section className="labs">
        <article className="lab-card" id="mask-lab" aria-labelledby="mask-heading">
          <div className="section-head">
            <h2 id="mask-heading">Mask Lab</h2>
            <p>Draw the pattern the EUV light will print. Your drawing appears on the 3D mask and wafer above. Click or drag to paint.</p>
          </div>
          <div
            className="mask-grid"
            role="grid"
            aria-label="Mask pattern editor, 12 by 12"
            onPointerLeave={() => setDrawing(null)}
            onPointerUp={() => setDrawing(null)}
          >
            {pattern.map((on, i) => (
              <button
                key={i}
                type="button"
                role="gridcell"
                aria-label={`Mask cell row ${Math.floor(i / GRID) + 1} column ${(i % GRID) + 1}`}
                aria-pressed={on}
                className={on ? "mask-cell on" : "mask-cell"}
                onPointerDown={(e) => { e.preventDefault(); setDrawing(!on); paint(i, !on); }}
                onPointerEnter={() => { if (drawing !== null) paint(i, drawing); }}
              />
            ))}
          </div>
          <div className="lab-actions">
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPattern(presetPattern("cpu"))}>CPU core preset</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPattern(presetPattern("memory"))}>Memory preset</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPattern((p) => p.map((v) => !v))}>Invert</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPattern(presetPattern("clear"))}>Clear</button>
          </div>
          <p className="lab-result">
            Pattern coverage <strong>{coverage}%</strong> · {pattern.filter(Boolean).length} of {pattern.length} cells.
            On a real mask this pattern is written by an electron beam and shrunk 4× by the projection optics onto the wafer.
          </p>
        </article>

        <article className="lab-card" id="code-lab" aria-labelledby="code-heading">
          <div className="section-head">
            <h2 id="code-heading">Chip Code Lab</h2>
            <p>Chips start as code. Edit real Verilog, run the educational simulator, download your <code>.v</code> file.</p>
          </div>
          <div className="preset-row" role="group" aria-label="Verilog presets">
            {VERILOG_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={p.id === presetId ? "btn btn-primary btn-small" : "btn btn-ghost btn-small"}
                aria-pressed={p.id === presetId}
                onClick={() => choosePreset(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <p className="preset-simple">{VERILOG_PRESETS.find((p) => p.id === presetId)?.simple}</p>
          <label className="code-label" htmlFor="verilog-editor">Verilog source</label>
          <textarea
            id="verilog-editor"
            className="code-editor"
            value={code}
            spellCheck={false}
            rows={14}
            onChange={(e) => { setCode(e.target.value); setRan(false); }}
          />
          <div className="lab-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={() => setRan(true)}>▶ Run simulation</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={downloadCode}>Download .v</button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={async () => { await navigator.clipboard.writeText(code); setCopied(true); }}
            >
              {copied ? "Copied ✓" : "Copy code"}
            </button>
          </div>
          {ran && (
            <div className="sim-result" aria-live="polite">
              <p className={sim.ok ? "sim-ok" : "sim-bad"}>
                {sim.ok ? "✓ " : "✗ "}{sim.messages.join(" ")}
              </p>
              <table>
                <thead><tr>{sim.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {sim.rows.map((row, i) => (
                    <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
                  ))}
                </tbody>
              </table>
              <p className="lab-result">Educational simulator for these presets — not a full Verilog compiler. Real flow: Verilog → synthesis → place &amp; route → GDS layout → foundry.</p>
            </div>
          )}
        </article>
      </section>

      <section className="physics" id="physics" aria-labelledby="physics-heading">
        <div className="section-head">
          <h2 id="physics-heading">Physics Calculator</h2>
          <p>The law that decides how small a chip feature can be: <strong>resolution = k₁ · λ / NA</strong> (Rayleigh criterion).</p>
        </div>
        <div className="physics-grid">
          <div className="controls">
            <div className="control">
              <span>Light source</span>
              <div className="preset-row">
                <button type="button" className={wavelength === 13.5 ? "btn btn-primary btn-small" : "btn btn-ghost btn-small"} onClick={() => { setWavelength(13.5); setNa(0.33); }}>EUV 13.5 nm</button>
                <button type="button" className={wavelength === 193 ? "btn btn-primary btn-small" : "btn btn-ghost btn-small"} onClick={() => { setWavelength(193); setNa(0.93); }}>DUV 193 nm</button>
              </div>
            </div>
            <label className="control">
              <span>Numerical aperture NA — <strong>{na.toFixed(2)}</strong></span>
              <input type="range" min={0.2} max={0.93} step={0.01} value={na} onChange={(e) => setNa(Number(e.target.value))} />
              <small>0.33 = current EUV · 0.55 = High-NA EUV · 0.93 = immersion DUV</small>
            </label>
            <label className="control">
              <span>Process factor k₁ — <strong>{k1.toFixed(2)}</strong></span>
              <input type="range" min={0.25} max={0.6} step={0.01} value={k1} onChange={(e) => setK1(Number(e.target.value))} />
              <small>Lower k₁ needs better masks, resists and process control. Physical limit ≈ 0.25.</small>
            </label>
            <label className="control">
              <span>Exposure dose — <strong>{dose} mJ/cm²</strong></span>
              <input type="range" min={10} max={80} step={1} value={dose} onChange={(e) => setDose(Number(e.target.value))} />
              <small>More dose = cleaner pattern, slower machine.</small>
            </label>
          </div>
          <dl className="physics-results">
            <div><dt>Smallest printable feature</dt><dd>{resolution.toFixed(1)} nm</dd><small>k₁·λ/NA with your settings</small></div>
            <div><dt>Depth of focus</dt><dd>{dof.toFixed(0)} nm</dd><small>How flat the wafer must stay in focus (approx.)</small></div>
            <div><dt>Throughput estimate</dt><dd>~{throughput} wafers/hour</dd><small>Educational estimate anchored to public NXE-class figures</small></div>
            <div><dt>Why EUV wins</dt><dd>{(193 / 13.5).toFixed(1)}× shorter λ</dd><small>Shorter wavelength prints smaller features at the same NA</small></div>
          </dl>
        </div>
      </section>

      <section className="layers" id="layers" aria-labelledby="layers-heading">
        <div className="section-head">
          <h2 id="layers-heading">Layer Stack — One Chip, Many Floors</h2>
          <p>A chip is a building. The 7 lithography steps repeat for every floor. Tap any layer to see what it does. Simple first, detail after.</p>
        </div>
        <div className="layers-grid">
          <div className="stack" role="listbox" aria-label="Chip layers, top to bottom">
            {[...CHIP_LAYERS].reverse().map((l) => {
              const index = CHIP_LAYERS.indexOf(l);
              return (
                <button
                  key={l.id}
                  type="button"
                  role="option"
                  aria-selected={index === layerIndex}
                  className={index === layerIndex ? "stack-layer active" : "stack-layer"}
                  style={{ background: `linear-gradient(180deg, ${l.color}dd, ${l.color}88)` }}
                  onClick={() => setLayerIndex(index)}
                >
                  <span>{l.name}</span>
                  <small>{l.material} · {l.thickness}</small>
                </button>
              );
            })}
          </div>
          <article className="inspector" aria-live="polite">
            <p className="eyebrow">Layer {layerIndex + 1} of {CHIP_LAYERS.length}</p>
            <h3>{layer.name}</h3>
            <p className="inspector-simple">{layer.simple}</p>
            <h4>How lithography makes it</h4>
            <p>{layer.litho}</p>
            <p className="param-chip">{layer.material} · {layer.thickness}</p>
            <p className="progress-label">Educational stack, simplified. A real advanced chip has 50–100+ lithography layers.</p>
          </article>
        </div>
      </section>

      <section className="yield" id="yield" aria-labelledby="yield-heading">
        <div className="section-head">
          <h2 id="yield-heading">Yield Lab — Why Clean Rooms Cost Billions</h2>
          <p>One dust particle can kill a chip. Move the sliders and watch good chips, bad chips and cost change. Green = good die, red = killed by a defect.</p>
        </div>
        <div className="physics-grid">
          <div className="controls">
            <label className="control">
              <span>Defect density — <strong>{defectDensity.toFixed(2)} defects/cm²</strong></span>
              <input type="range" min={0} max={2} step={0.05} value={defectDensity} onChange={(e) => setDefectDensity(Number(e.target.value))} />
              <small>Advanced fabs fight to stay near 0.1 or below. 0 = perfect, impossible in real life.</small>
            </label>
            <label className="control">
              <span>Die size — <strong>{dieArea} mm²</strong></span>
              <input type="range" min={25} max={400} step={5} value={dieArea} onChange={(e) => setDieArea(Number(e.target.value))} />
              <small>Bigger die = more area for a defect to land on = lower yield. This is why giant AI chips are expensive.</small>
            </label>
            <label className="control">
              <span>Processed wafer cost — <strong>${waferCost.toLocaleString()}</strong></span>
              <input type="range" min={2000} max={30000} step={500} value={waferCost} onChange={(e) => setWaferCost(Number(e.target.value))} />
              <small>Advanced-node wafer, educational estimate.</small>
            </label>
            <dl className="physics-results yield-results">
              <div><dt>Yield (Murphy model)</dt><dd>{(yieldMurphy * 100).toFixed(1)}%</dd><small>Poisson model: {(yieldPoisson * 100).toFixed(1)}%</small></div>
              <div><dt>Dies per 300mm wafer</dt><dd>{grossDies}</dd><small>Before defects</small></div>
              <div><dt>Good dies</dt><dd>{goodDies}</dd><small>What you can actually sell</small></div>
              <div><dt>Cost per good die</dt><dd>${costPerGoodDie.toFixed(2)}</dd><small>Wafer cost ÷ good dies</small></div>
            </dl>
          </div>
          <div className="wafer-map-card">
            <svg viewBox="-1.05 -1.05 2.1 2.1" className="wafer-map" role="img" aria-label={`Wafer map, about ${(yieldMurphy * 100).toFixed(0)} percent good dies`}>
              <circle cx="0" cy="0" r="1" fill="#0a1428" stroke="#38e1ff" strokeWidth="0.015" />
              {waferMap.map((cell, i) => (
                <rect
                  key={i}
                  x={cell.x - 0.045}
                  y={cell.y - 0.045}
                  width="0.09"
                  height="0.09"
                  rx="0.015"
                  fill={cell.good ? "#3ddc97" : "#ff6b7a"}
                  opacity="0.9"
                />
              ))}
            </svg>
            <p className="lab-result">Wafer map is a seeded illustration of the Murphy yield, not a measurement. Models: Poisson Y = e^(−D₀A), Murphy Y = ((1−e^(−D₀A))/(D₀A))².</p>
          </div>
        </div>
      </section>

      <section className="overlay" id="overlay" aria-labelledby="overlay-heading">
        <div className="section-head">
          <h2 id="overlay-heading">Overlay Lab — Land the Via on the Pad</h2>
          <p>Every new layer must land exactly on the layer below. Shift the alignment and watch the via (cyan circle) slide off its pad. Simple rule: land = chip works, miss = chip dead.</p>
        </div>
        <div className="physics-grid">
          <div className="controls">
            <label className="control">
              <span>Overlay error X — <strong>{overlayX.toFixed(1)} nm</strong></span>
              <input type="range" min={-12} max={12} step={0.5} value={overlayX} onChange={(e) => setOverlayX(Number(e.target.value))} />
              <small>Advanced scanners hold total overlay near 1–2 nm.</small>
            </label>
            <label className="control">
              <span>Overlay error Y — <strong>{overlayY.toFixed(1)} nm</strong></span>
              <input type="range" min={-12} max={12} step={0.5} value={overlayY} onChange={(e) => setOverlayY(Number(e.target.value))} />
            </label>
            <label className="control">
              <span>Dose error — <strong>{doseError > 0 ? "+" : ""}{doseError}%</strong></span>
              <input type="range" min={-20} max={20} step={1} value={doseError} onChange={(e) => setDoseError(Number(e.target.value))} />
              <small>More dose prints a thinner line (positive resist, simplified sensitivity).</small>
            </label>
            <dl className="physics-results yield-results">
              <div><dt>Verdict</dt><dd className={`verdict-${overlay.verdict.toLowerCase()}`}>{overlay.verdict}</dd><small>{overlay.simple}</small></div>
              <div><dt>Total overlay</dt><dd>{overlay.overlayNm.toFixed(1)} nm</dd><small>Budget example (stage+lens+mask+wafer RSS): {overlayBudget.toFixed(1)} nm</small></div>
              <div><dt>Landing margin</dt><dd>{overlay.marginNm.toFixed(1)} nm</dd><small>Pad 40 nm, via 24 nm, margin 8 nm per side before shift</small></div>
              <div><dt>Printed line width</dt><dd>{overlay.printedCdNm.toFixed(1)} nm</dd><small>Target 24 nm, overlap approx. {overlay.overlapPct}%</small></div>
            </dl>
          </div>
          <div className="wafer-map-card">
            <svg viewBox="-62 -62 124 124" className="wafer-map" role="img" aria-label={`Via shifted ${overlay.overlayNm.toFixed(1)} nanometres, verdict ${overlay.verdict}`}>
              <rect x="-40" y="-40" width="80" height="80" rx="6" fill="#f2b544" opacity="0.85" />
              <rect x="-40" y="-40" width="80" height="80" rx="6" fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="4 3" />
              <line x1="-55" y1="0" x2="55" y2="0" stroke="#38e1ff" strokeWidth="0.7" opacity="0.5" />
              <line x1="0" y1="-55" x2="0" y2="55" stroke="#38e1ff" strokeWidth="0.7" opacity="0.5" />
              <circle cx={overlayX * 2} cy={overlayY * 2} r="24" fill="#38e1ff" opacity="0.9" />
              <circle cx={overlayX * 2} cy={overlayY * 2} r="24" fill="none" stroke="#fff" strokeWidth="1.2" />
              <circle cx={overlayX * 2} cy={overlayY * 2} r="2.5" fill="#04121c" />
            </svg>
            <p className="lab-result">Gold square = pad below (40 nm). Cyan circle = via from the layer above (24 nm). Educational model, labelled estimate — real overlay is measured on alignment marks across the whole wafer.</p>
          </div>
        </div>
      </section>

      <section className="roadmap" id="roadmap" aria-labelledby="roadmap-heading">
        <div className="section-head">
          <h2 id="roadmap-heading">Factory Roadmap — CEO View</h2>
          <p>America, China and Europe compete on chips because chips power AI, phones, cars and defence. Winning starts with skills and design, not slogans. This is the honest sequence.</p>
        </div>
        <ol className="roadmap-grid">
          <li><strong>Phase 1 — Simulator (this repo)</strong><p>Understand lithography physics, run the 3D machine, draw masks, write Verilog. Concept clear before capital.</p></li>
          <li><strong>Phase 2 — Chip design in code</strong><p>RTL design, simulation, synthesis and layout with open tools (Yosys, OpenROAD, Sky130 PDK). Output: a GDS layout file.</p></li>
          <li><strong>Phase 3 — First real silicon</strong><p>Send the design on a shared MPW shuttle run at a foundry. One wafer, many designs, affordable first chip.</p></li>
          <li><strong>Phase 4 — Package &amp; test</strong><p>Packaging, bring-up on a test board, measure real performance against the simulator.</p></li>
          <li><strong>Phase 5 — Product</strong><p>A chip that solves one real problem, with customers, supply chain and IP. That is how a factory is earned.</p></li>
          <li><strong>Never fake it</strong><p>No code-only claim of a physical EUV machine. Every number labelled: measured, estimated, or simulated.</p></li>
        </ol>
      </section>

      <footer className="footer">
        <p><strong>CHIPSET</strong> — interactive EUV lithography simulator, Mask Lab and Verilog Chip Code Lab.</p>
        <p>Educational model, not to scale. TSMC and ASML are trademarks of their owners; this project is independent and not affiliated with them.</p>
      </footer>
    </main>
  );
}
