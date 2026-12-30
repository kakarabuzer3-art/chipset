// uart_tx — first RTL block of the Chipset project.
//
// Sends one byte as a standard UART frame on a single wire:
//   idle(1) -> start(0) -> data bits d0..d7 (LSB first) -> stop(1) -> idle(1)
//
// Concept: a baud-rate divider counts clock cycles per bit, a bit counter
// walks the 10-bit frame register, and `busy` tells the sender to wait.
// This is real synthesizable Verilog — the same style that goes to a foundry.

module uart_tx #(
  parameter CLKS_PER_BIT = 434  // 50 MHz clock / 115200 baud = 434.03
) (
  input  wire       clk,
  input  wire       rst_n,   // active-low reset
  input  wire       start,   // pulse high for one clock to send `data`
  input  wire [7:0] data,    // byte to send
  output reg        tx,      // serial line, idle high
  output reg        busy     // high while a frame is being sent
);
  reg [15:0] clk_count;
  reg [3:0]  bit_index;
  reg [9:0]  frame;          // {stop, data[7:0], start}

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      tx        <= 1'b1;
      busy      <= 1'b0;
      clk_count <= 16'd0;
      bit_index <= 4'd0;
      frame     <= 10'h3FF;
    end else if (!busy && start) begin
      frame     <= {1'b1, data, 1'b0};
      busy      <= 1'b1;
      clk_count <= 16'd0;
      bit_index <= 4'd0;
    end else if (busy) begin
      tx <= frame[bit_index];
      if (clk_count == CLKS_PER_BIT - 1) begin
        clk_count <= 16'd0;
        if (bit_index == 4'd9) begin
          busy <= 1'b0;
          tx   <= 1'b1;
        end else begin
          bit_index <= bit_index + 4'd1;
        end
      end else begin
        clk_count <= clk_count + 16'd1;
      end
    end
  end
endmodule
