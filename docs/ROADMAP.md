# Factory Roadmap

Goal: understand the lithography machine, design a chip in code, then get a
first real chip fabricated. In that order. No step is skipped or faked.

## Phase 1 — Simulator (this repo, v1)

- [x] 3D EUV scanner: source, mask, projection optics, wafer stage
- [x] Seven process steps with simple explanation + physics + machine part
- [x] Mask Lab pattern editor linked to the 3D wafer
- [x] Verilog Chip Code Lab with educational simulator
- [x] Physics calculator (Rayleigh resolution, depth of focus, throughput estimate)
- [x] Layer stack view: substrate → gate → contacts → metal/via → pads (v1.1)
- [x] Defect/yield simulator: Poisson/Murphy yield, wafer map, cost per good die (v1.1)
- [x] Overlay error + dose variation simulator (v1.2)

## Phase 2 — Chip design in code

- [x] First RTL block: UART transmitter + testbench in `rtl/` (v1.1)
- [x] UART receiver + TX→RX loopback testbench (v1.2)
- Learn RTL design properly: combinational, sequential, FSM, datapath
- Open-source flow: Yosys (synthesis) → OpenROAD (place & route) → Sky130 PDK
- Design a small real block: UART, SPI controller, or a tiny RISC-V core
- Output of this phase is a GDS layout file, verified by DRC/LVS

## Phase 3 — First real silicon

- Submit the design to a shared MPW shuttle run (many designs, one wafer)
- Budget honestly: shuttle slot, packaging, test board
- Receive packaged chips and bring them up on a bench

## Phase 4 — Package, test, measure

- Compare measured performance against the simulator
- Publish results with proof, including failures

## Phase 5 — Product

- One chip solving one real problem, with customers and supply chain
- Only then does "factory" become a serious word

## Rules

1. Understand → Plan → Act, every time.
2. Never claim a physical machine or chip exists when only code exists.
3. Every number is labelled: measured, estimated, or simulated.
4. Fix two, break three is banned: neighbour-check after every change.
