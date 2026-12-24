# Quantitative trading

Ardi Trading • Research & engineering. Six interactive experiments in research quality, trading judgment and market infrastructure.

[Open in browser](https://ardi-trading.github.io/quant-portfolio/) · [Portfolio](https://ardi-trading.github.io/quant-portfolio/)

![Desktop demonstration](preview.png)

Static directory of six independent labs. Open docs/index.html. Verify all project and source links after deployment.
## Provenance

AI-assisted development. All simulations are hypothetical and use original synthetic fixtures. No investment advice. No external libraries, fonts, analytics or bundled third-party assets. Python is a separate runtime under the PSF License. No license is granted for original code.

## FillCheck

[Launch the reconciliation tool](https://ardi-trading.github.io/quant-portfolio/fillcheck.html). Download docs/fillcheck.html to use it offline. The single file includes the interface, parser and comparison functions. Run node --test fillcheck.test.cjs for the dependency-free tests.

If an exchange reports two partial fills, an order-level comparison could conceal one missing receipt. Compare one execution per row with a unique shared fill ID. Load the synthetic example, or clear it and choose two files. Extra columns are ignored. The page documents column names and aliases. Duplicate IDs are quarantined for manual review. Numbers are compared as normalized decimal strings to preserve precision. No server, storage or analytics. Download only the discrepancies and handle that report as private data.

Files must use matching units and a common fee currency. No order aggregation, fuzzy matching or currency conversion. One account and venue per comparison. Verify both inputs before correcting any record.

### Adapting two exports

Edit either text box or load UTF-8 files. Choose a delimiter per input. Use the six drop-downs on each side to match your own headers. Editing rows preserves the assignments. Changing a header or separator rebuilds them. Select Skip fee on both sides to exclude fees. Compare reads the current text. The input files are never modified.
