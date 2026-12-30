// uart_loopback_tb — transmitter wired straight into receiver.
// Sends 'A' (0x41) and 'K' (0x4B), checks the receiver returns the same bytes.
// Run with Icarus Verilog:
//   iverilog -o uart_loopback_tb rtl/uart_tx.v rtl/uart_rx.v rtl/uart_loopback_tb.v
//   vvp uart_loopback_tb
`timescale 1ns / 1ps

module uart_loopback_tb;
  reg        clk = 1'b0;
  reg        rst_n = 1'b0;
  reg        start = 1'b0;
  reg  [7:0] tx_data = 8'h00;
  wire       tx_line;
  wire       tx_busy;
  wire [7:0] rx_data;
  wire       rx_valid;
  wire       rx_error;

  uart_tx #(.CLKS_PER_BIT(16)) tx_dut (
    .clk(clk), .rst_n(rst_n), .start(start),
    .data(tx_data), .tx(tx_line), .busy(tx_busy)
  );

  uart_rx #(.CLKS_PER_BIT(16)) rx_dut (
    .clk(clk), .rst_n(rst_n), .rx(tx_line),
    .data(rx_data), .data_valid(rx_valid), .framing_error(rx_error)
  );

  always #5 clk = ~clk;  // 100 MHz simulation clock

  integer errors;
  reg [7:0] received;
  reg       got_byte;

  always @(posedge clk) begin
    if (rx_valid) begin
      received <= rx_data;
      got_byte <= 1'b1;
    end
  end

  task send_and_check(input [7:0] byte_to_send);
    begin
      got_byte = 1'b0;
      tx_data = byte_to_send;
      @(posedge clk) start = 1'b1;
      @(posedge clk) start = 1'b0;
      wait (got_byte == 1'b1);
      #1;
      if (received === byte_to_send && rx_error === 1'b0) begin
        $display("OK   loopback 0x%02h received correctly", byte_to_send);
      end else begin
        $display("FAIL loopback sent 0x%02h received 0x%02h error=%b",
                 byte_to_send, received, rx_error);
        errors = errors + 1;
      end
      wait (tx_busy == 1'b0);
      #100;
    end
  endtask

  initial begin
    errors = 0;
    got_byte = 1'b0;
    #50 rst_n = 1'b1;
    #50;
    send_and_check(8'h41);  // 'A'
    send_and_check(8'h4B);  // 'K'
    send_and_check(8'h00);
    send_and_check(8'hFF);
    if (errors == 0)
      $display("PASS: uart loopback TX->RX all bytes correct");
    else
      $display("FAIL: %0d loopback errors", errors);
    $finish;
  end
endmodule
