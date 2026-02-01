# Sample Usage Examples

## Monitor Mempool in Real-Time

```bash
# Terminal UI mode (interactive)
npm run mempool

# Simple polling mode
npm run mempool -- --no-ui --refresh 60
```

## Analyze Transactions

```bash
# Analyze a recent CoinJoin transaction
npm run analyze -- --txid a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d

# Verbose mode with full input/output details
npm run analyze -- --txid <txid> --verbose
```

## Fee Estimation

```bash
# Get fee for next block confirmation
npm run fee -- --target-blocks 1 --priority high

# Standard transaction, 6 block target
npm run fee -- --target-blocks 6

# Large consolidation transaction (800 vBytes)
npm run fee -- --size 800 --target-blocks 12 --priority low
```

## Example Output

### Transaction Analysis

```
Transaction Analysis:
  TXID: a1075db55...
  Size: 1248 bytes (312 vB)
  Fee: 6240 sats (20 sat/vB)
  Inputs: 8 | Outputs: 8
  Confirmed: Yes

Detected Patterns:
  → Possible CoinJoin (privacy transaction)
  → Uses SegWit (lower fees)
  → RBF enabled (replaceable)
```

### Fee Recommendation

```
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

## Use Cases

### 1. Before Sending a Transaction
Check current mempool conditions and get optimal fee rate:
```bash
npm run fee -- --target-blocks 3 --size 220
```

### 2. Monitoring Network Congestion
Track mempool size during high-activity periods:
```bash
npm run mempool -- --refresh 15
```

### 3. Research Transaction Patterns
Analyze exchange or mixing service transactions:
```bash
npm run analyze -- --txid <exchange_tx> --verbose
```

### 4. Debugging Stuck Transactions
Check if your transaction is in mempool and estimate confirmation:
```bash
npm run analyze -- --txid <your_tx>
npm run fee -- --target-blocks 1  # Compare with current fastest fee
```

## Tips

- During high congestion (Ordinals inscriptions, meme coins), fees can spike 10x
- SegWit transactions are ~30% cheaper than legacy
- RBF allows you to increase fees if transaction is stuck
- CoinJoin transactions are typically larger and more expensive
- Weekend fees are often 30-50% lower than weekdays
