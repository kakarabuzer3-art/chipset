export type VerilogPreset = {
  id: string;
  name: string;
  simple: string;
  code: string;
};

export const VERILOG_PRESETS: VerilogPreset[] = [
  {
    id: "full-adder",
    name: "Full Adder",
    simple: "Adds two bits plus a carry-in. Billions of these make a CPU adder.",
    code: `module full_adder (
  input  wire a,
  input  wire b,
  input  wire cin,
  output wire sum,
  output wire cout
);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (cin & (a ^ b));
endmodule
`,
  },
  {
    id: "mux",
    name: "2-to-1 MUX",
    simple: "A selector switch: sel chooses which input goes to the output.",
    code: `module mux2 (
  input  wire d0,
  input  wire d1,
  input  wire sel,
  output wire y
);
  assign y = sel ? d1 : d0;
endmodule
`,
  },
  {
    id: "counter",
    name: "4-Bit Counter",
    simple: "Counts clock ticks 0 to 15, then wraps. The heartbeat block of digital chips.",
    code: `module counter4 (
  input  wire       clk,
  input  wire       rst_n,
  output reg  [3:0] count
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n)
      count <= 4'd0;
    else
      count <= count + 4'd1;
  end
endmodule
`,
  },
  {
    id: "uart-tx",
    name: "UART Transmitter",
    simple: "Sends one byte as a serial frame: start bit, 8 data bits, stop bit. Full design in rtl/uart_tx.v.",
    code: `module uart_tx #(
  parameter CLKS_PER_BIT = 434  // 50 MHz / 115200 baud
) (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       start,
  input  wire [7:0] data,
  output reg        tx,
  output reg        busy
);
  reg [15:0] clk_count;
  reg [3:0]  bit_index;
  reg [9:0]  frame;  // stop, data[7:0], start

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      tx <= 1'b1; busy <= 1'b0;
      clk_count <= 0; bit_index <= 0; frame <= 10'h3FF;
    end else if (!busy && start) begin
      frame <= {1'b1, data, 1'b0};
      busy <= 1'b1; clk_count <= 0; bit_index <= 0;
    end else if (busy) begin
      tx <= frame[bit_index];
      if (clk_count == CLKS_PER_BIT - 1) begin
        clk_count <= 0;
        if (bit_index == 9) begin
          busy <= 1'b0; tx <= 1'b1;
        end else begin
          bit_index <= bit_index + 1;
        end
      end else begin
        clk_count <= clk_count + 1;
      end
    end
  end
endmodule
`,
  },
];

export type SimResult = {
  ok: boolean;
  messages: string[];
  rows: string[][];
  headers: string[];
};

/**
 * Educational simulator for the built-in presets.
 * It sanity-checks the edited code shape, then simulates the preset's logic.
 * It is NOT a full Verilog compiler — that honest limit is shown in the UI.
 */
export function simulatePreset(presetId: string, code: string): SimResult {
  const messages: string[] = [];
  if (!/module\s+\w+/.test(code)) messages.push("Missing: module declaration");
  if (!code.includes("endmodule")) messages.push("Missing: endmodule");
  if (!/(assign|always)/.test(code)) messages.push("Missing: assign or always block");
  const ok = messages.length === 0;
  if (ok) messages.push("Syntax shape OK (module, logic block, endmodule found).");

  if (presetId === "full-adder") {
    const rows: string[][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i >> 2) & 1, b = (i >> 1) & 1, cin = i & 1;
      const sum = a ^ b ^ cin;
      const cout = (a & b) | (cin & (a ^ b));
      rows.push([String(a), String(b), String(cin), String(sum), String(cout)]);
    }
    return { ok, messages, headers: ["a", "b", "cin", "sum", "cout"], rows };
  }
  if (presetId === "mux") {
    const rows: string[][] = [];
    for (let i = 0; i < 8; i++) {
      const d0 = (i >> 2) & 1, d1 = (i >> 1) & 1, sel = i & 1;
      rows.push([String(d0), String(d1), String(sel), String(sel ? d1 : d0)]);
    }
    return { ok, messages, headers: ["d0", "d1", "sel", "y"], rows };
  }
  if (presetId === "uart-tx") {
    // Send byte 0x41 = 'A' = 0100_0001, LSB first: start, d0..d7, stop.
    const byte = 0x41;
    const labels = ["start", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "stop"];
    const bits = [0, ...Array.from({ length: 8 }, (_, i) => (byte >> i) & 1), 1];
    const rows = bits.map((bit, i) => [String(i), labels[i], String(bit), i === 0 ? "line pulled low" : i === 9 ? "line back to idle" : `data bit ${i - 1} of 'A' (0x41)`]);
    return { ok, messages, headers: ["bit #", "meaning", "tx line", "note"], rows };
  }
  const rows: string[][] = [];
  for (let tick = 0; tick < 16; tick++) {
    rows.push([String(tick), tick.toString(2).padStart(4, "0"), String(tick)]);
  }
  return { ok, messages, headers: ["clock tick", "count[3:0]", "decimal"], rows };
}
