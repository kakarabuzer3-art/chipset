# RTL — Chip Design in Code

Phase 2 of the roadmap starts here: real, synthesizable Verilog blocks,
each with a testbench. Small first, correct first.

## Blocks

| Block | File | What it does | Test |
|---|---|---|---|
| UART transmitter | `uart_tx.v` | Sends one byte as start + 8 data + stop bits | `uart_tx_tb.v` sends `0x41` ('A') and checks all 10 frame bits |
| UART receiver | `uart_rx.v` | Centre-samples each bit, rebuilds the byte, flags framing errors | `uart_loopback_tb.v` wires TX→RX and checks `0x41`, `0x4B`, `0x00`, `0xFF` |

## Concept, simple words

A UART sends data on one wire. The line rests high (idle). To send a byte it
pulls the line low for one bit-time (start), then sends the 8 data bits
lowest-first, then high again (stop). Both sides agree the bit speed (baud)
in advance — here 115200 baud from a 50 MHz clock, so each bit lasts
434 clock cycles.

## Run the test

With Icarus Verilog installed:

```bash
iverilog -o uart_tx_tb rtl/uart_tx.v rtl/uart_tx_tb.v
vvp uart_tx_tb
```

Expected: 10 `OK` lines and `PASS: uart_tx sent 0x41 frame correctly`.

Without Icarus, the frame logic mirror check runs anywhere Node runs:

```bash
node scripts/verify-uart.mjs
```

Honest label: the Node script verifies the frame-bit logic, not the Verilog
itself. The Verilog PASS claim needs the Icarus run above.

## Next blocks

1. ~~`uart_rx.v` — receiver with mid-bit sampling~~ done in v1.2
2. `spi_master.v` — SPI controller
3. Tiny RISC-V core (RV32I subset) — the real Phase 2 target
4. Synthesis with Yosys → place & route with OpenROAD → Sky130 PDK → GDS
