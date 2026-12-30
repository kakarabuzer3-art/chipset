// uart_rx — receiver half of the Chipset UART.
//
// Concept: the line rests high. A falling edge means a start bit. The
// receiver waits half a bit-time, confirms the line is still low (real
// start, not noise), then samples each data bit at its centre — the safest
// point, farthest from the edges where timing error lives.
// A 2-flop synchronizer first brings the async rx pin safely into clk domain.

module uart_rx #(
  parameter CLKS_PER_BIT = 434  // 50 MHz clock / 115200 baud = 434.03
) (
  input  wire       clk,
  input  wire       rst_n,         // active-low reset
  input  wire       rx,            // serial line in, idle high
  output reg  [7:0] data,          // received byte
  output reg        data_valid,    // one-clock pulse when a byte is ready
  output reg        framing_error  // stop bit was not high
);
  // 2-flop synchronizer for the asynchronous rx pin.
  reg rx_meta, rx_sync;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      rx_meta <= 1'b1;
      rx_sync <= 1'b1;
    end else begin
      rx_meta <= rx;
      rx_sync <= rx_meta;
    end
  end

  localparam IDLE  = 2'd0;
  localparam START = 2'd1;
  localparam DATA  = 2'd2;
  localparam STOP  = 2'd3;

  reg [1:0]  state;
  reg [15:0] clk_count;
  reg [2:0]  bit_index;
  reg [7:0]  shift;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      state         <= IDLE;
      clk_count     <= 16'd0;
      bit_index     <= 3'd0;
      shift         <= 8'd0;
      data          <= 8'd0;
      data_valid    <= 1'b0;
      framing_error <= 1'b0;
    end else begin
      data_valid <= 1'b0;  // pulse, cleared every clock unless set below
      case (state)
        IDLE: begin
          clk_count     <= 16'd0;
          bit_index     <= 3'd0;
          framing_error <= 1'b0;
          if (rx_sync == 1'b0)
            state <= START;
        end
        START: begin
          // Wait half a bit, then confirm the start bit is real.
          if (clk_count == (CLKS_PER_BIT / 2) - 1) begin
            clk_count <= 16'd0;
            if (rx_sync == 1'b0)
              state <= DATA;
            else
              state <= IDLE;  // noise glitch, ignore
          end else begin
            clk_count <= clk_count + 16'd1;
          end
        end
        DATA: begin
          if (clk_count == CLKS_PER_BIT - 1) begin
            clk_count        <= 16'd0;
            shift[bit_index] <= rx_sync;  // sample at bit centre
            if (bit_index == 3'd7) begin
              bit_index <= 3'd0;
              state     <= STOP;
            end else begin
              bit_index <= bit_index + 3'd1;
            end
          end else begin
            clk_count <= clk_count + 16'd1;
          end
        end
        STOP: begin
          if (clk_count == CLKS_PER_BIT - 1) begin
            clk_count <= 16'd0;
            state     <= IDLE;
            data      <= shift;
            if (rx_sync == 1'b1) begin
              data_valid    <= 1'b1;
              framing_error <= 1'b0;
            end else begin
              framing_error <= 1'b1;  // stop bit missing: bad frame
            end
          end else begin
            clk_count <= clk_count + 16'd1;
          end
        end
        default: state <= IDLE;
      endcase
    end
  end
endmodule
