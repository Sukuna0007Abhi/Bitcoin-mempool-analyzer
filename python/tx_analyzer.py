#!/usr/bin/env python3
"""
Bitcoin transaction analyzer - detects patterns like coinjoin,
consolidations, and exchange behavior.
"""

import argparse
import json
import sys
import requests
from typing import Dict, List, Any, Optional

MEMPOOL_API = "https://mempool.space/api"

def fetch_transaction(txid: str) -> Optional[Dict[str, Any]]:
    """Fetch transaction data from mempool.space API"""
    try:
        response = requests.get(f"{MEMPOOL_API}/tx/{txid}", timeout=10)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f"Error fetching transaction: {e}", file=sys.stderr)
        return None

def detect_patterns(tx_data: Dict[str, Any]) -> List[str]:
    """Detect common transaction patterns"""
    patterns = []
    
    vin_count = len(tx_data.get('vin', []))
    vout_count = len(tx_data.get('vout', []))
    
    # Consolidation pattern (many inputs → few outputs)
    if vin_count > 10 and vout_count <= 2:
        patterns.append("Consolidation (combining UTXOs)")
    
    # Distribution pattern (few inputs → many outputs)
    if vin_count <= 2 and vout_count > 10:
        patterns.append("Distribution (exchange/service payout)")
    
    # Potential CoinJoin (many inputs, many outputs, similar amounts)
    if vin_count >= 5 and vout_count >= 5:
        output_values = [vout.get('value', 0) for vout in tx_data.get('vout', [])]
        # Check if there are multiple equal-value outputs
        value_counts = {}
        for val in output_values:
            value_counts[val] = value_counts.get(val, 0) + 1
        
        if any(count >= 3 for count in value_counts.values()):
            patterns.append("Possible CoinJoin (privacy transaction)")
    
    # Check for OP_RETURN (data storage)
    for vout in tx_data.get('vout', []):
        script_pub_key = vout.get('scriptpubkey_type', '')
        if script_pub_key == 'op_return':
            patterns.append("Contains OP_RETURN data")
            break
    
    # Check for SegWit usage
    if tx_data.get('weight', 0) < tx_data.get('size', 1) * 4:
        patterns.append("Uses SegWit (lower fees)")
    
    # RBF (Replace-by-Fee) enabled
    for vin in tx_data.get('vin', []):
        if vin.get('sequence', 0xffffffff) < 0xffffffff - 1:
            patterns.append("RBF enabled (replaceable)")
            break
    
    # Dust outputs (very small amounts)
    dust_threshold = 546  # satoshis
    dust_count = sum(1 for vout in tx_data.get('vout', []) 
                     if vout.get('value', 0) < dust_threshold)
    if dust_count > 0:
        patterns.append(f"Contains {dust_count} dust output(s)")
    
    return patterns

def analyze_transaction(txid: str) -> Dict[str, Any]:
    """Main analysis function"""
    tx_data = fetch_transaction(txid)
    
    if not tx_data:
        return {
            'error': 'Failed to fetch transaction',
            'txid': txid
        }
    
    # Extract relevant information
    inputs = []
    for vin in tx_data.get('vin', []):
        prevout = vin.get('prevout', {})
        inputs.append({
            'txid': vin.get('txid', ''),
            'vout': vin.get('vout', 0),
            'address': prevout.get('scriptpubkey_address', 'unknown'),
            'value': prevout.get('value', 0)
        })
    
    outputs = []
    for vout in tx_data.get('vout', []):
        outputs.append({
            'address': vout.get('scriptpubkey_address', 'unknown'),
            'value': vout.get('value', 0),
            'scriptType': vout.get('scriptpubkey_type', 'unknown')
        })
    
    # Calculate metrics
    size = tx_data.get('size', 0)
    vsize = tx_data.get('weight', 0) // 4
    weight = tx_data.get('weight', 0)
    fee = tx_data.get('fee', 0)
    fee_rate = round(fee / vsize, 2) if vsize > 0 else 0
    
    # Detect patterns
    patterns = detect_patterns(tx_data)
    
    # Calculate "efficiency score" (0-100)
    # Higher score = more efficient transaction
    score = 100
    if fee_rate > 50:
        score -= 20  # High fee
    if len(inputs) > 5:
        score -= 10  # Many inputs (higher size)
    if any('dust' in p.lower() for p in patterns):
        score -= 15  # Dust outputs are inefficient
    if 'segwit' in ' '.join(patterns).lower():
        score += 10  # SegWit bonus
    
    score = max(0, min(100, score))
    
    return {
        'txid': txid,
        'size': size,
        'vsize': vsize,
        'weight': weight,
        'fee': fee,
        'feeRate': fee_rate,
        'confirmed': tx_data.get('status', {}).get('confirmed', False),
        'blockHeight': tx_data.get('status', {}).get('block_height'),
        'inputs': inputs,
        'outputs': outputs,
        'patterns': patterns,
        'score': score
    }

def main():
    parser = argparse.ArgumentParser(description='Analyze Bitcoin transaction')
    parser.add_argument('--txid', required=True, help='Transaction ID')
    
    args = parser.parse_args()
    
    result = analyze_transaction(args.txid)
    print(json.dumps(result, indent=2))

if __name__ == '__main__':
    main()
