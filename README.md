# Quantitative trading

Ardi Trading • Research & engineering. Six interactive experiments in research quality, trading judgment and market infrastructure.

[Open in browser](https://ardi-trading.github.io/quant-portfolio/) · [Portfolio](https://ardi-trading.github.io/quant-portfolio/)

![Desktop demonstration](preview.png)

Static directory of six independent labs. Open docs/index.html. Verify all project and source links after deployment.
## Provenance

AI-assisted development. All simulations are hypothetical and use original synthetic fixtures. No investment advice. No external libraries, fonts, analytics or bundled third-party assets. Python is a separate runtime under the PSF License. No license is granted for original code.

## FillCheck Pro · exact ID mode

[Launch the reconciliation tool](https://ardi-trading.github.io/quant-portfolio/fillcheck.html). Download docs/fillcheck.html to use it offline. The single file includes the interface, parser and comparison functions. Run node --test fillcheck.test.cjs for the dependency-free tests.

If an exchange reports two partial fills, an order-level comparison could conceal one missing receipt. Compare one execution per row with a unique shared fill ID. Load the synthetic example, or clear it and choose two files. Extra columns are ignored. The page documents column names and aliases. Duplicate IDs are quarantined for manual review. Numbers are compared as normalized decimal strings to preserve precision. No server, storage or analytics. Download only the discrepancies and handle that report as private data.

Files must use matching units and a common fee currency. Exact mode performs no aggregation or currency conversion. One account and venue per comparison. Verify both inputs before correcting any record.

### Adapting two exports

Edit either text box or load UTF-8 files. Choose a delimiter per input. Use the six drop-downs on each side to match your own headers. Editing rows preserves the assignments. Changing a header or separator rebuilds them. Select Skip fee on both sides to exclude fees. Compare reads the current text. The input files are never modified.

## Trading desk

Each tool is a standalone HTML file with browser-side calculations, CSV input and local export. Save the HTML to run offline. Use anonymized records, especially when sharing reports. No server-side storage, external dependencies, account connections or telemetry. All examples are synthetic. These are educational review tools, with no guarantees on execution.

- [StopGuard](https://ardi-trading.github.io/quant-portfolio/stopguard.html) compares a shared stop with individual stops for scaled entries. Planned downside sums each positive unit loss times size. Gains do not offset losses. The separate historical worksheet takes accepted coverage snapshots, not raw broker messages. Unknown coverage remains unknown. The last row ends the period. Enter the same unit convention throughout.
- [BalanceBridge](https://ardi-trading.github.io/quant-portfolio/balancebridge.html) reconciles settled statements per account and asset. Use signed amounts and reference IDs. It computes with 12 decimal fixed-point precision, quarantines repeated references in the same account and asset, and checks internal transfers for matching opposite amounts across two accounts. Include both account statements and use the same cutoff. It cannot infer missing prices or distinguish two offsetting errors from a balanced ledger.
- [PathLens](https://ardi-trading.github.io/quant-portfolio/pathlens.html) tests one trade from the first candle open. Compare 25 stop and target distance pairs. Ambiguous bars show both extremes. Compare the two example resolutions or paste regular UTC bars for your own period. Bars need to be aligned before import. The tighter sample may still contain ambiguity.
- [FillCheck Pro](https://ardi-trading.github.io/quant-portfolio/fillcheck.html) retains exact ID mode. Reconstruction searches venue subsets per journal row within the selected UTC time window. It requires matching symbol, side and exact total quantity. Price tolerance applies to the quantity-weighted average in basis points. Fee mismatches, overlapping candidates and unused fills require review. IDs must be unique within each file but can differ across files. The search stops above 2,000 records per side, 14 eligible fills per row or 250,000 search nodes. It does not choose a global assignment. Up to 12 decimal places in reconstruction.

Run both test suites using Node.js 24 with `node --test desk.test.cjs fillcheck.test.cjs`. Twelve checks passed locally covering sizing, short positions, event duration, duplicates, transfer pairs, competing fills, decimal precision, CSV mapping, gap stops and candle ambiguity.

## The Credit Clock · cross-asset research

[Open the interactive study](https://ardi-trading.github.io/quant-portfolio/credit-clock.html). The market view loads the official [TradingView Advanced Chart](https://www.tradingview.com/widget-docs/widgets/charts/advanced-chart/) online. Coinbase BTC/USD and ETH/USD or SPY and ONEQ fund prices share a time axis with FRED BAMLH0A0HYM2 in its own pane. The funds track the S&P 500 and Nasdaq Composite respectively. Fees, distributions and tracking differences affect comparisons. TradingView controls history, quote delays and availability. This page includes third-party code and has no file inputs.

### Separate [offline lab](https://ardi-trading.github.io/quant-portfolio/credit-lab.html)

This standalone HTML runs offline with no external scripts or feeds. It cannot read the chart widget. Five additional tests run with `node --test credit-clock.test.cjs`. This is one focused experiment within a broader research program.

The research question is whether reversals in unusually wide or narrow credit spreads line up with asset-price turning points. The tool separates hindsight labels, availability assumptions and delayed price returns. The event detector only sees the credit observations through the confirmation date. It never consults future market returns. A separate scoring step evaluates those outcomes. The centered window necessarily uses future observations.

Two generated examples show shared and independent shocks. For local analysis supply a pair of ISO date and value CSVs. Use percentage points for spreads, positive closes for market data and just one series per file. Each CSV needs a header. Changing the price series also changes the intersection of available weekdays. Use smaller samples when exploring long histories on low-powered devices.

The public demo distributes no historical market series. See [FRED series notes](https://fred.stlouisfed.org/series/BAMLH0A0HYM2) for source restrictions. No results are investment advice. The delay is a sensitivity parameter, not verified real-time publication data.

### Market and timeframe selection

Select Bitcoin, Ether, the S&P 500 or Nasdaq Composite. The examples use different artificial price paths against one common simulated spread. No prices are fetched. To compare historical observations locally, choose the daily credit CSV and select up to four daily price CSVs together using headers CBBTCUSD, CBETHUSD, SP500 and NASDAQCOM. A single generic price file uses the selected market label. A missing asset stays unavailable until imported.

Weekly and monthly views take the final shared weekday close in each Monday-based week or calendar month and include the last partial period. The entire event study is recomputed. Defaults for daily, weekly and monthly respectively are 126/26/6 prior observations, a 10/4/2-bar confirmation window, 20/8/3 bars on each side for scoring, proximity bands of 5/2/1 bars and a 2/1/1-bar delay. Short monthly samples are exploratory. The original six-month lookback is approximately preserved. Changing timeframe resets the frequency-dependent controls.
