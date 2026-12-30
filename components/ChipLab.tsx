"use client";

import { useEffect, useRef, useState } from "react";

type LabChip = "led-blink" | "counter" | "uart" | "adder";

const CHIPS: { id: LabChip; name: string; simple: string; rtl: string }[] = [
  { id: "led-blink", name: "LED Blinker", simple: "The first chip everyone builds. It counts clock ticks and flips an LED on and off.", rtl: "rtl/led_blink.v" },
  { id: "counter", name: "Counter + Display", simple: "Counts 0 to 15 and shows the number on a 7-segment display, like a lift floor indicator.", rtl: "rtl/seven_seg.v" },
  { id: "uart", name: "UART Messenger", simple: "Sends a letter on one wire to the phone screen. Same design as rtl/uart_tx.v + uart_rx.v.", rtl: "rtl/uart_tx.v" },
  { id: "adder", name: "Full Adder", simple: "Adds binary numbers with switches. This is the heart of every calculator and CPU.", rtl: "Chip Code Lab preset" },
];

const SEGMENTS: Record<number, string> = {
  0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg",
  5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg",
  10: "abcefg", 11: "cdefg", 12: "adef", 13: "bcdeg", 14: "adefg", 15: "aefg",
};

function SevenSeg({ value }: { value: number }) {
  const on = SEGMENTS[value] ?? "";
  const seg = (id: string, points: string) => (
    <polygon points={points} fill={on.includes(id) ? "#ff5a5a" : "rgba(255,255,255,0.08)"} />
  );
  return (
    <svg viewBox="0 0 60 100" className="seven-seg" role="img" aria-label={`Display shows ${value.toString(16).toUpperCase()}`}>
      {seg("a", "10,4 50,4 54,9 50,14 10,14 6,9")}
      {seg("b", "52,16 56,20 54,44 49,48 46,44 47,20")}
      {seg("c", "54,54 56,80 52,86 47,82 46,56 49,52")}
      {seg("d", "50,88 54,93 50,98 10,98 6,93 10,88")}
      {seg("e", "13,82 8,86 4,80 6,54 11,52 14,56")}
      {seg("f", "8,16 13,20 14,44 11,48 6,44 4,20")}
      {seg("g", "10,46 50,46 54,51 50,56 10,56 6,51")}
    </svg>
  );
}

export default function ChipLab() {
  const [chip, setChip] = useState<LabChip>("led-blink");
  const [power, setPower] = useState(true);
  const [speed, setSpeed] = useState(2); // ticks per second
  const [tick, setTick] = useState(0);
  const [swA, setSwA] = useState(false);
  const [swB, setSwB] = useState(false);
  const [swCin, setSwCin] = useState(false);
  const [phoneText, setPhoneText] = useState("");
  const [letter, setLetter] = useState("A");
  const [log, setLog] = useState<string[]>(["Bench ready. Pick a chip, press power, watch it live."]);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!power) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000 / speed);
    return () => clearInterval(id);
  }, [power, speed]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log]);

  const say = (line: string) => setLog((l) => [...l.slice(-30), line]);

  const ledOn = power && chip === "led-blink" && tick % 2 === 0;
  const count = tick % 16;
  const sum = (swA ? 1 : 0) + (swB ? 1 : 0) + (swCin ? 1 : 0);

  const sendLetter = () => {
    if (!power) { say("Power is OFF — turn the bench on first."); return; }
    const ch = (letter || "A").slice(0, 1).toUpperCase();
    const code = ch.charCodeAt(0);
    const frame = [0, ...Array.from({ length: 8 }, (_, i) => (code >> i) & 1), 1].join("");
    say(`TX sent '${ch}' frame ${frame} on one wire…`);
    setTimeout(() => {
      setPhoneText((t) => (t + ch).slice(-24));
      say(`RX received '${ch}' (0x${code.toString(16).toUpperCase()}) — phone screen updated.`);
    }, 450);
  };

  const pickChip = (id: LabChip) => {
    setChip(id);
    setTick(0);
    const c = CHIPS.find((x) => x.id === id);
    if (c) say(`Placed ${c.name} on the bench (${c.rtl}).`);
  };

  return (
    <section className="chip-lab" id="chip-lab" aria-labelledby="chip-lab-heading">
      <div className="section-head">
        <h2 id="chip-lab-heading">Chip Lab — Test Your Chip Live</h2>
        <p>Your electronics bench. Place a chip, turn on power, flip switches, and watch the LED, the display and the phone screen react — the same logic the real Verilog in <code>rtl/</code> runs.</p>
      </div>

      <div className="lab-chip-row" role="tablist" aria-label="Choose a chip">
        {CHIPS.map((c) => (
          <button key={c.id} role="tab" aria-selected={chip === c.id}
            className={`chip-card ${chip === c.id ? "active" : ""}`} onClick={() => pickChip(c.id)}>
            <strong>{c.name}</strong>
            <span>{c.simple}</span>
            <small>{c.rtl}</small>
          </button>
        ))}
      </div>

      <div className="bench">
        <div className="bench-board">
          <div className="bench-top">
            <button className={`power-btn ${power ? "on" : ""}`} onClick={() => { setPower(!power); say(power ? "Power OFF. Bench is dark." : "Power ON. Clock is running."); }}>
              {power ? "⏻ Power ON" : "⏻ Power OFF"}
            </button>
            <label className="control bench-speed">
              <span>Clock speed — <strong>{speed} ticks/sec</strong></span>
              <input type="range" min={1} max={10} step={1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
              <small>Real chips tick billions of times per second. We slow time so your eyes can follow.</small>
            </label>
            <div className="tick-readout">tick <strong>{tick}</strong></div>
          </div>

          <div className="bench-stage">
            <div className="bench-device">
              <div className={`led ${ledOn || (power && chip === "adder" && sum % 2 === 1) ? "lit" : ""}`} aria-label="LED" />
              <span>LED {chip === "adder" ? "(sum bit)" : ""}</span>
              <small>{power ? (chip === "led-blink" ? (ledOn ? "ON" : "OFF") : chip === "adder" ? (sum % 2 === 1 ? "ON" : "OFF") : "—") : "no power"}</small>
            </div>

            <div className="bench-device">
              <SevenSeg value={power && chip === "counter" ? count : power && chip === "adder" ? sum : 0} />
              <span>7-segment display</span>
              <small>{power && chip === "counter" ? `count ${count} (hex ${count.toString(16).toUpperCase()})` : power && chip === "adder" ? `sum = ${sum}` : "—"}</small>
            </div>

            <div className="phone" aria-label="Phone screen">
              <div className="phone-notch" />
              <div className="phone-screen">
                <small>UART receiver</small>
                <p className="phone-text">{phoneText || "…"}</p>
                <small>{power ? "listening on rx pin" : "phone waiting, bench off"}</small>
              </div>
              <span>Mobile display</span>
            </div>
          </div>

          {chip === "adder" && (
            <div className="switch-row">
              {([["Switch A", swA, setSwA], ["Switch B", swB, setSwB], ["Carry in", swCin, setSwCin]] as const).map(([label, val, set]) => (
                <button key={label} className={`switch ${val ? "on" : ""}`} onClick={() => set(!val)} aria-pressed={val}>
                  {label}: {val ? "1" : "0"}
                </button>
              ))}
              <p className="lab-result">Sum bit = {sum % 2}, carry out = {sum >= 2 ? 1 : 0}. LED shows the sum bit, display shows the total.</p>
            </div>
          )}

          {chip === "uart" && (
            <div className="switch-row">
              <label className="letter-input">
                Letter to send
                <input value={letter} maxLength={1} onChange={(e) => setLetter(e.target.value)} aria-label="Letter to send" />
              </label>
              <button className="btn btn-primary btn-small" onClick={sendLetter}>Send to phone</button>
              <p className="lab-result">One wire, start bit + 8 data bits + stop bit — exactly the frame rtl/uart_tx.v sends.</p>
            </div>
          )}

          {(chip === "led-blink" || chip === "counter") && (
            <p className="lab-result">{chip === "led-blink"
              ? "The chip counts clock ticks. Every tick it flips the LED. Change the clock speed and feel the rhythm change."
              : "Every tick adds 1. After 15 it wraps back to 0 — that wrap is how all digital counting works."}</p>
          )}
        </div>

        <div className="bench-log" ref={logRef} aria-live="polite" aria-label="Bench log">
          {log.map((line, i) => <p key={i}>{line}</p>)}
        </div>
      </div>

      <p className="lab-result honest-note">
        <strong>Real-life promise, honestly:</strong> build the same design from the Verilog in <code>rtl/</code> on an FPGA board and the logic gives the same result — same LED rhythm, same count, same letter on the screen. What the lab does not simulate is electricity itself: real voltage, current and a resistor for the LED are your board’s job. Logic same, physics respected.
      </p>
    </section>
  );
}
