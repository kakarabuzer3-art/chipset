"use client";

import { useState } from "react";

type Part = {
  id: string;
  name: string;
  simple: string;
  real: string;
};

const PARTS: Part[] = [
  { id: "laser", name: "Drive Laser (CO₂)", simple: "A very powerful laser that shoots tin drops. In a real fab it often sits on the floor below the scanner.", real: "CO₂ drive laser, tens of kW class, two pulses per droplet: a pre-pulse flattens the drop, the main pulse makes plasma." },
  { id: "tin", name: "Tin Droplet Generator", simple: "Sprays tiny tin drops, 50,000 per second, each thinner than a hair.", real: "Molten tin droplets ~25 µm, ~50 kHz. Each drop is hit twice by the laser and becomes EUV-emitting plasma." },
  { id: "source", name: "Source Vessel + Collector", simple: "The hot plasma glows with EUV light. A big curved mirror collects it, like a torch reflector.", real: "Collector mirror with Mo/Si multilayer coating; source power at intermediate focus in the 250–500 W class on NXE:3800E." },
  { id: "illuminator", name: "Illuminator", simple: "Shapes the light beam so it falls on the mask evenly, at exactly the right angles.", real: "Faceted mirrors set illumination shape (conventional, dipole, quadrupole…) for each pattern type." },
  { id: "reticle", name: "Reticle (Mask) Stage", simple: "Holds the mask with the chip pattern. It races back and forth while printing.", real: "6×6 inch (152 mm) reflective mask, 4× larger than the printed pattern. Stage acceleration reported up to ~32g class." },
  { id: "optics", name: "Projection Optics — 6 Mirrors", simple: "No glass lens can bend EUV light, so six perfect mirrors shrink the pattern 4 times onto the wafer.", real: "0.33 NA, 13 nm resolution (ASML stated). Mirror surface error is picometre class — smoother than a road scaled to a country." },
  { id: "wafer-stage", name: "Wafer Stage (Dual)", simple: "Holds the wafer and moves it with nanometre precision. Two stages swap so one prints while the other measures.", real: "300 mm wafer, 26×33 mm exposure field, overlay ≤1.5 nm product / ≤0.9 nm matched (NXE:3800E, ASML stated)." },
  { id: "vacuum", name: "Vacuum Chamber", simple: "Air eats EUV light, so the whole light path lives in vacuum, like outer space inside the machine.", real: "High vacuum throughout the optical path; hydrogen gas manages tin debris on the collector." },
  { id: "foup", name: "FOUP Load Ports", simple: "Sealed boxes bring wafers in and out without dust. A robot arm moves each wafer.", real: "Front-opening unified pods, 25 wafers each; double-slotted load lock on NXE:3800E for 220 wafers/hour." },
  { id: "metrology", name: "Metrology + Control", simple: "Sensors measure position billions of times and correct every shake before it ruins the print.", real: "Interferometers and encoders hold stage position to sub-nanometre while scanning; dose controlled per field." },
];

export default function MachineLab() {
  const [view, setView] = useState<"external" | "internal">("internal");
  const [selected, setSelected] = useState<Part>(PARTS[5]);
  const [beamOn, setBeamOn] = useState(true);

  const pick = (id: string) => {
    const p = PARTS.find((x) => x.id === id);
    if (p) setSelected(p);
  };
  const hl = (id: string) => (selected.id === id ? "#38e1ff" : "rgba(255,255,255,0.55)");

  return (
    <section className="machine-lab" id="machine-lab" aria-labelledby="machine-lab-heading">
      <div className="section-head">
        <h2 id="machine-lab-heading">Machine Lab — The Real EUV Machine, Outside and Inside</h2>
        <p>Modelled on ASML’s TWINSCAN NXE:3800E from public specifications. Switch between the external cabinet and the internal cutaway, then tap any part to learn what it really does.</p>
      </div>

      <div className="machine-controls">
        <button className={`switch ${view === "external" ? "on" : ""}`} onClick={() => setView("external")}>External view</button>
        <button className={`switch ${view === "internal" ? "on" : ""}`} onClick={() => setView("internal")}>Internal cutaway</button>
        <button className={`switch ${beamOn ? "on" : ""}`} onClick={() => setBeamOn(!beamOn)}>EUV beam {beamOn ? "ON" : "OFF"}</button>
        <span className="machine-scale">Real size ≈ a bus: ~10 m long, ~3.5 m tall, ~140 tonnes (public estimates)</span>
      </div>

      <div className="machine-grid">
        <div className="machine-stage">
          {view === "external" ? (
            <svg viewBox="0 0 640 360" className="machine-svg" role="img" aria-label="External view of EUV scanner cabinet with FOUP load ports and operator screen">
              <rect x="70" y="60" width="430" height="240" rx="14" fill="#dfe6ee" />
              <rect x="70" y="60" width="430" height="240" rx="14" fill="none" stroke="#8fa3b8" strokeWidth="2" />
              {[150, 240, 330, 420].map((x) => <line key={x} x1={x} y1="66" x2={x} y2="294" stroke="#b7c4d4" strokeWidth="2" />)}
              <rect x="92" y="86" width="120" height="26" rx="6" fill="#0b1e33" />
              <text x="102" y="104" fill="#38e1ff" fontSize="13" fontWeight="700">TWINSCAN EUV</text>
              <circle cx="470" cy="92" r="7" fill="#4ade80" />
              <circle cx="470" cy="112" r="7" fill="#f2b544" opacity="0.35" />
              <circle cx="470" cy="132" r="7" fill="#ff5a5a" opacity="0.35" />
              <text x="452" y="152" fill="#43536a" fontSize="10">status</text>
              <g onClick={() => pick("foup")} style={{ cursor: "pointer" }}>
                <rect x="520" y="150" width="86" height="110" rx="10" fill="#f2b544" stroke={hl("foup")} strokeWidth="3" />
                {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="532" y1={172 + i * 18} x2="594" y2={172 + i * 18} stroke="#8a5a10" strokeWidth="3" />)}
                <text x="540" y="282" fill="#f2b544" fontSize="12" fontWeight="700">FOUP</text>
              </g>
              <rect x="92" y="240" width="150" height="42" rx="8" fill="#c8d4e2" />
              <text x="104" y="266" fill="#43536a" fontSize="11">service doors · cleanroom panels</text>
              <circle cx="120" cy="318" r="10" fill="#f2b544" />
              <rect x="112" y="328" width="16" height="26" rx="6" fill="#38e1ff" />
              <text x="136" y="346" fill="#9fb3c8" fontSize="11">human (1.8 m) for scale</text>
              <line x1="70" y1="306" x2="500" y2="306" stroke="#38e1ff" strokeDasharray="5 4" />
              <text x="240" y="300" fill="#38e1ff" fontSize="11">≈ 10 m cabinet</text>
            </svg>
          ) : (
            <svg viewBox="0 0 640 360" className="machine-svg" role="img" aria-label="Internal cutaway: laser, tin source, collector, illuminator, reticle, projection mirrors, wafer stage">
              <rect x="30" y="30" width="580" height="300" rx="16" fill="rgba(56,225,255,0.04)" stroke="rgba(255,255,255,0.25)" strokeDasharray="6 5" />
              <text x="44" y="52" fill="#9fb3c8" fontSize="11">VACUUM CHAMBER — air would absorb EUV</text>
              {beamOn && (
                <polyline points="96,268 150,150 250,96 380,96 430,150 430,238" fill="none" stroke="#38e1ff" strokeWidth="3" opacity="0.9" />
              )}
              <g onClick={() => pick("laser")} style={{ cursor: "pointer" }}>
                <rect x="52" y="250" width="88" height="40" rx="8" fill="#1d3a5f" stroke={hl("laser")} strokeWidth="3" />
                <text x="62" y="274" fill="#fff" fontSize="11" fontWeight="700">CO₂ LASER</text>
              </g>
              <g onClick={() => pick("tin")} style={{ cursor: "pointer" }}>
                <rect x="128" y="108" width="44" height="26" rx="6" fill="#5f4a1d" stroke={hl("tin")} strokeWidth="3" />
                <text x="122" y="100" fill="#f2b544" fontSize="11" fontWeight="700">TIN DROPS</text>
                <circle cx="150" cy="150" r="6" fill="#fff" />
                <circle cx="150" cy="150" r="13" fill="rgba(56,225,255,0.35)" />
              </g>
              <g onClick={() => pick("source")} style={{ cursor: "pointer" }}>
                <path d="M108 118 Q84 150 108 186" fill="none" stroke={hl("source")} strokeWidth="7" />
                <text x="52" y="210" fill="#9fb3c8" fontSize="11">collector mirror</text>
              </g>
              <g onClick={() => pick("illuminator")} style={{ cursor: "pointer" }}>
                <rect x="216" y="74" width="70" height="40" rx="8" fill="#243b2e" stroke={hl("illuminator")} strokeWidth="3" />
                <text x="222" y="98" fill="#fff" fontSize="10" fontWeight="700">ILLUMINATOR</text>
              </g>
              <g onClick={() => pick("reticle")} style={{ cursor: "pointer" }}>
                <rect x="336" y="80" width="88" height="14" rx="4" fill="#f2b544" stroke={hl("reticle")} strokeWidth="3" />
                <text x="336" y="70" fill="#f2b544" fontSize="11" fontWeight="700">RETICLE (MASK)</text>
              </g>
              <g onClick={() => pick("optics")} style={{ cursor: "pointer" }}>
                <rect x="392" y="128" width="76" height="84" rx="12" fill="#2a1d4d" stroke={hl("optics")} strokeWidth="3" />
                {[0, 1, 2].map((i) => <path key={i} d={`M404 ${148 + i * 24} Q430 ${158 + i * 24} 456 ${148 + i * 24}`} fill="none" stroke="#c4b5fd" strokeWidth="3" />)}
                <text x="392" y="228" fill="#c4b5fd" fontSize="11" fontWeight="700">6 MIRRORS</text>
              </g>
              <g onClick={() => pick("wafer-stage")} style={{ cursor: "pointer" }}>
                <ellipse cx="430" cy="252" rx="62" ry="14" fill="#7dd3fc" stroke={hl("wafer-stage")} strokeWidth="3" />
                <rect x="392" y="266" width="76" height="26" rx="6" fill="#1d3a5f" />
                <text x="368" y="312" fill="#7dd3fc" fontSize="11" fontWeight="700">WAFER STAGE</text>
              </g>
              <g onClick={() => pick("foup")} style={{ cursor: "pointer" }}>
                <rect x="532" y="196" width="62" height="84" rx="9" fill="#f2b544" stroke={hl("foup")} strokeWidth="3" />
                <text x="544" y="300" fill="#f2b544" fontSize="11" fontWeight="700">FOUP</text>
              </g>
              <g onClick={() => pick("metrology")} style={{ cursor: "pointer" }}>
                <rect x="216" y="262" width="110" height="38" rx="8" fill="#17352b" stroke={hl("metrology")} strokeWidth="3" />
                <text x="228" y="285" fill="#4ade80" fontSize="10" fontWeight="700">METROLOGY</text>
              </g>
              <g onClick={() => pick("vacuum")} style={{ cursor: "pointer" }}>
                <text x="470" y="52" fill="#9fb3c8" fontSize="11" fontWeight="700">tap chamber = vacuum</text>
              </g>
            </svg>
          )}
          <div className="part-inspector" aria-live="polite">
            <h3>{selected.name}</h3>
            <p>{selected.simple}</p>
            <p className="part-real">{selected.real}</p>
          </div>
        </div>

        <div className="machine-side">
          <div className="part-list">
            {PARTS.map((p) => (
              <button key={p.id} className={`switch ${selected.id === p.id ? "on" : ""}`} onClick={() => pick(p.id)}>{p.name}</button>
            ))}
          </div>
          <dl className="spec-table">
            <div><dt>Wavelength</dt><dd>13.5 nm EUV</dd></div>
            <div><dt>Numerical aperture</dt><dd>0.33 NA</dd></div>
            <div><dt>Resolution</dt><dd>13 nm</dd></div>
            <div><dt>Throughput</dt><dd>220 wafers/hour</dd></div>
            <div><dt>Overlay</dt><dd>≤1.5 nm / ≤0.9 nm matched</dd></div>
            <div><dt>Exposure field</dt><dd>26 × 33 mm</dd></div>
            <div><dt>Wafer</dt><dd>300 mm</dd></div>
            <div><dt>Price class</dt><dd>~$200M+</dd></div>
          </dl>
          <p className="lab-result">Specs: ASML stated values for TWINSCAN NXE:3800E (throughput at 30 mJ/cm² dose). Size, weight and price are public estimates.</p>
        </div>
      </div>

      <p className="lab-result honest-note">
        <strong>Honest limit:</strong> this is the closest public model, not ASML’s secret blueprint. The real machine’s exact internal design is proprietary — no one outside ASML can copy it point for point. What matches reality here: the parts, their order, the light path, and every number above. What is simplified: exact shapes and positions inside the cabinet.
      </p>
    </section>
  );
}
