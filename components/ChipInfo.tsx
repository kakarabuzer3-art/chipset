"use client";

import { useMemo, useState } from "react";
import { CHIP_INFO, INFO_CATEGORIES, type ChipInfo as Info, type InfoCategory } from "@/lib/chipInfo";

const CAT_COLOR: Record<InfoCategory, string> = {
  Companies: "#38e1ff",
  Machines: "#c4b5fd",
  Materials: "#4ade80",
  Process: "#f2b544",
  "Chip Parts": "#ff8fab",
  Concepts: "#7dd3fc",
};

export default function ChipInfo() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<InfoCategory | "All">("All");
  const [selected, setSelected] = useState<Info>(CHIP_INFO[0]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHIP_INFO.filter((i) =>
      (cat === "All" || i.category === cat) &&
      (!q || i.name.toLowerCase().includes(q) || i.symbol.toLowerCase().includes(q) || i.simple.toLowerCase().includes(q))
    );
  }, [query, cat]);

  return (
    <section className="chip-info" id="chip-info" aria-labelledby="chip-info-heading">
      <div className="section-head">
        <h2 id="chip-info-heading">Chip Info — Learn the Whole Chip World</h2>
        <p>Like a periodic table for chips: every company, machine, material, process, part and idea in one grid. Search, filter, tap a tile, read it in simple words first.</p>
      </div>

      <div className="info-tools">
        <input
          className="info-search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim()) setCat("All"); }}
          placeholder="Search chip info… try TSMC, wafer, yield"
          aria-label="Search chip info"
        />
        <div className="info-cats">
          {(["All", ...INFO_CATEGORIES] as const).map((c) => (
            <button key={c} className={`switch ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
        <span className="info-count">{visible.length} of {CHIP_INFO.length} entries</span>
      </div>

      <div className="info-grid-wrap">
        <div className="info-grid">
          {visible.map((i) => (
            <button
              key={i.id}
              className={`info-tile ${selected.id === i.id ? "active" : ""}`}
              style={{ borderColor: selected.id === i.id ? CAT_COLOR[i.category] : undefined }}
              onClick={() => setSelected(i)}
              aria-pressed={selected.id === i.id}
            >
              <span className="info-symbol" style={{ color: CAT_COLOR[i.category] }}>{i.symbol}</span>
              <span className="info-name">{i.name}</span>
              <small>{i.category}</small>
            </button>
          ))}
          {visible.length === 0 && <p className="lab-result">No entry matches. Try a shorter word, like “chip”, “wafer” or “TSMC”.</p>}
        </div>

        <aside className="info-detail" aria-live="polite">
          <span className="info-symbol big" style={{ color: CAT_COLOR[selected.category] }}>{selected.symbol}</span>
          <h3>{selected.name}</h3>
          <small className="info-cat-label">{selected.category}</small>
          <p className="info-simple">{selected.simple}</p>
          <p className="info-real">{selected.real}</p>
          <p className="info-fact">★ {selected.fact}</p>
        </aside>
      </div>
    </section>
  );
}
