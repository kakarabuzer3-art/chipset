// led_blink — the first chip everyone builds.
// Counts clock ticks; every HALF_PERIOD ticks it flips the LED.
// Chip Lab runs this exact logic with slowed-down time.

module led_blink #(
  parameter HALF_PERIOD = 25_000_000  // 50 MHz clock -> LED flips every 0.5 s
) (
  input  wire clk,
  input  wire rst_n,
  output reg  led
);
  reg [31:0] count;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      count <= 32'd0;
      led   <= 1'b0;
    end else if (count == HALF_PERIOD - 1) begin
      count <= 32'd0;
      led   <= ~led;
    end else begin
      count <= count + 32'd1;
    end
  end
endmodule
