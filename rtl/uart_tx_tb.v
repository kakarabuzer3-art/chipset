// uart_tx_tb — testbench: sends 'A' (0x41) and checks every frame bit.
// Run with Icarus Verilog:
//   iverilog -o uart_tx_tb rtl/uart_tx.v rtl/uart_tx_tb.v && vvp uart_tx_tb
`timescale 1ns / 1ps

module uart_tx_tb;
  reg        clk = 1'b0;
  reg        rst_n = 1'b0;
  reg        start = 1'b0;
  reg  [7:0] data = 8'h41;  // 'A' = 0100_0001
  wire       tx;
  wire       busy;

  // Fast divider for simulation: 4 clocks per bit.
  uart_tx #(.CLKS_PER_BIT(4)) dut (
    .clk(clk), .rst_n(rst_n), .start(start),
    .data(data), .tx(tx), .busy(busy)
  );

  always #5 clk = ~clk;  // 100 MHz simulation clock

  // Expected frame, LSB first: start, d0..d7 of 0x41, stop.
  reg expected [0:9];
  integer i;
  integer errors;

  initial begin
    expected[0] = 1'b0;  // start
    expected[1] = 1'b1;  // d0
    expected[2] = 1'b0;  // d1
    expected[3] = 1'b0;  // d2
    expected[4] = 1'b0;  // d3
    expected[5] = 1'b0;  // d4
    expected[6] = 1'b0;  // d5
    expected[7] = 1'b1;  // d6
    expected[8] = 1'b0;  // d7
    expected[9] = 1'b1;  // stop
    errors = 0;

    #20 rst_n = 1'b1;
    #10 start = 1'b1;
    #10 start = 1'b0;

    // Sample the middle of each bit period (4 clocks = 40 ns per bit).
    #20;
    for (i = 0; i < 10; i = i + 1) begin
      if (tx !== expected[i]) begin
        $display("FAIL bit %0d: tx=%b expected=%b", i, tx, expected[i]);
        errors = errors + 1;
      end else begin
        $display("OK   bit %0d: tx=%b", i, tx);
      end
      #40;
    end

    if (errors == 0)
      $display("PASS: uart_tx sent 0x41 frame correctly");
    else
      $display("FAIL: %0d bit errors", errors);
    $finish;
  end
endmodule
