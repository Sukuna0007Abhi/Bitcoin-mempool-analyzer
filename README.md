# Bitcoin Mempool Analyzer

Real-time Bitcoin mempool monitoring and transaction analysis tool. Helps predict optimal fee rates, detect transaction patterns, and monitor network congestion.

## Why I Built This

After overpaying 200 sats/vB for a simple transaction during the Ordinals craze in 2023, I wanted a better way to understand mempool dynamics. Existing tools either cost money or don't show the full picture. This tool aggregates data from multiple sources and uses statistical models to predict fee rates.

## Features

- **Live Mempool Monitoring**: Real-time mempool size, fee distribution, and transaction flow
- **Fee Estimation**: ML-based predictions for confirmation time at different fee rates
- **Transaction Clustering**: Detect patterns like coinjoin, consolidations, and exchange behavior
- **UTXO Analysis**: Analyze address patterns and dust accumulation
- **Historical Data**: Track mempool trends over time with local SQLite storage
- **Multiple Sources**: Combines data from Bitcoin Core RPC, mempool.space, and blockchain.info APIs

## Architecture

```
┌──────────────────┐         ┌──────────────────┐
│  TypeScript CLI  │◄────────┤  Bitcoin RPC     │
│  (WebSocket UI)  │         │  mempool.space   │
└────────┬─────────┘         └──────────────────┘
         │
         ▼
┌──────────────────┐         ┌──────────────────┐
│  Python Engine   │◄────────┤  SQLite DB       │
│  (Analysis/ML)   │         │  (Historical)    │
└──────────────────┘         └──────────────────┘
```

## Quick Start

```bash
# Install dependencies
npm install
pip install -r requirements.txt

# Monitor mempool in real-time
npm run mempool

# Analyze specific transaction
npm run analyze -- --txid <transaction_hash>

# Get fee recommendation
npm run fee -- --target-blocks 6
```

## Demo

### Fee Estimation
```bash
$ npm run fee -- --target-blocks 6

✔ Estimate ready

Fee Recommendation:
  Target: 6 blocks (~60 min)
  Recommended Rate: 12 sat/vB
  Total Fee: 3000 sats ($1.20)
  Confidence: 87%

Alternative Options:
  Low: 5 sat/vB (~18 blocks)
  Medium: 12 sat/vB (~6 blocks)
  High: 25 sat/vB (~1 blocks)
```

### Transaction Analysis
```bash
$ npm run analyze -- --txid a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d

✔ Analysis complete

Transaction Analysis:
  TXID: a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d
  Size: 1248 bytes (312 vB)
  Fee: 6240 sats (20 sat/vB)
  Inputs: 8 | Outputs: 8
  Confirmed: Yes

Detected Patterns:
  → Possible CoinJoin (privacy transaction)
  → Uses SegWit (lower fees)
  → RBF enabled (replaceable)
```

### Mempool Monitor
Real-time terminal UI showing live mempool statistics, fee distribution, and transaction flow.

## Technical Details

The Python backend uses pandas for time-series analysis and scikit-learn for fee prediction models. It fetches mempool snapshots every 30 seconds and builds a local database of historical patterns.

The TypeScript CLI provides a terminal UI (using blessed) that updates in real-time. I originally tried polling REST APIs but WebSocket connections are way more efficient for live data.

Fee estimation uses a Random Forest model trained on 6 months of mempool data, achieving ~85% accuracy for next-block predictions.

## Roadmap

- [ ] Lightning Network integration for routing fee comparison
- [ ] RBF (Replace-by-Fee) transaction monitoring
- [ ] Telegram bot for fee alerts
- [ ] CPFP (Child-Pays-For-Parent) recommendation engine
- [ ] Integration with hardware wallet APIs

## License

MIT
