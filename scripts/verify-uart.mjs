// Frame-logic mirror check for rtl/uart_tx.v.
// Verifies the bit order the Verilog implements: start(0), data LSB-first, stop(1).
// This does NOT compile Verilog — use Icarus Verilog for that (see rtl/README.md).

function uartFrame(byte) {
  return [0, ...Array.from({ length: 8 }, (_, i) => (byte >> i) & 1), 1];
}

const cases = [
  { byte: 0x41, name: "'A'", expected: [0, 1, 0, 0, 0, 0, 0, 1, 0, 1] },
  { byte: 0x00, name: "0x00", expected: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1] },
  { byte: 0xff, name: "0xFF", expected: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  { byte: 0x55, name: "0x55", expected: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1] },
];

let failures = 0;
for (const { byte, name, expected } of cases) {
  const frame = uartFrame(byte);
  const ok = frame.every((bit, i) => bit === expected[i]);
  console.log(`${ok ? "PASS" : "FAIL"} uart frame ${name}: ${frame.join("")}`);
  if (!ok) failures++;
}

// Baud divider sanity: 50 MHz / 115200 = 434.03 -> 434, error < 0.01%.
const divider = Math.round(50_000_000 / 115_200);
const actualBaud = 50_000_000 / divider;
const errorPct = Math.abs(actualBaud - 115_200) / 115_200 * 100;
console.log(`Baud divider ${divider}, actual ${actualBaud.toFixed(1)} baud, error ${errorPct.toFixed(4)}%`);
if (divider !== 434 || errorPct > 0.1) failures++;

// Receiver mirror: decode a frame the way uart_rx.v samples it.
function uartDecode(frame) {
  if (frame[0] !== 0) return { error: "no start bit" };
  let byte = 0;
  for (let i = 0; i < 8; i++) byte |= frame[1 + i] << i;
  if (frame[9] !== 1) return { error: "framing error: stop bit low", byte };
  return { byte };
}

for (const { byte, name } of cases) {
  const decoded = uartDecode(uartFrame(byte));
  const ok = decoded.byte === byte && !decoded.error;
  console.log(`${ok ? "PASS" : "FAIL"} uart rx decode ${name}: 0x${(decoded.byte ?? 0).toString(16).padStart(2, "0")}`);
  if (!ok) failures++;
}
const badFrame = uartFrame(0x41);
badFrame[9] = 0;
const bad = uartDecode(badFrame);
console.log(`${bad.error ? "PASS" : "FAIL"} uart rx framing error detected: ${bad.error ?? "none"}`);
if (!bad.error) failures++;

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log("All UART frame checks PASS");
