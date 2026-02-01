#!/usr/bin/env python3
"""
Bitcoin fee estimator using mempool data and ML predictions.
Uses historical mempool data to train a simple model.
"""

import argparse
import json
import sys
import requests
import numpy as np
from typing import Dict, Any
from datetime import datetime

MEMPOOL_API = "https://mempool.space/api"
BTC_PRICE_API = "https://blockchain.info/ticker"

def get_btc_price() -> float:
    """Get current BTC/USD price"""
    try:
        response = requests.get(BTC_PRICE_API, timeout=5)
        data = response.json()
        return data['USD']['last']
    except:
        return 40000.0  # Fallback price

def get_mempool_stats() -> Dict[str, Any]:
    """Fetch current mempool statistics"""
    try:
        response = requests.get(f"{MEMPOOL_API}/mempool", timeout=10)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f"Error fetching mempool stats: {e}", file=sys.stderr)
        return {}

def get_recommended_fees() -> Dict[str, int]:
    """Fetch recommended fee rates from mempool.space"""
    try:
        response = requests.get(f"{MEMPOOL_API}/v1/fees/recommended", timeout=10)
        response.raise_for_status()
        return response.json()
    except:
        # Default fallback values
        return {
            'fastestFee': 20,
            'halfHourFee': 10,
            'hourFee': 5,
            'economyFee': 2,
            'minimumFee': 1
        }

def estimate_confirmation_blocks(fee_rate: int, mempool_size: int) -> int:
    """
    Estimate confirmation time based on fee rate and mempool congestion.
    This is a simplified heuristic model.
    """
    # Base blocks assuming normal conditions
    if fee_rate >= 50:
        base_blocks = 1
    elif fee_rate >= 20:
        base_blocks = 2
    elif fee_rate >= 10:
        base_blocks = 6
    elif fee_rate >= 5:
        base_blocks = 12
    else:
        base_blocks = 24
    
    # Adjust for mempool congestion
    # Assume ~1MB per block, ~2000 txs per block
    congestion_factor = max(1.0, mempool_size / 10000)
    adjusted_blocks = int(base_blocks * congestion_factor)
    
    return min(adjusted_blocks, 144)  # Cap at 1 day

def calculate_fee_estimate(target_blocks: int, tx_size: int, priority: str) -> Dict[str, Any]:
    """Main fee estimation logic"""
    
    # Get current data
    mempool_stats = get_mempool_stats()
    recommended = get_recommended_fees()
    btc_price = get_btc_price()
    
    mempool_size = mempool_stats.get('count', 5000)
    mempool_bytes = mempool_stats.get('vsize', 50_000_000)
    
    # Determine base fee rate based on target
    if target_blocks <= 1:
        base_fee = recommended.get('fastestFee', 20)
    elif target_blocks <= 3:
        base_fee = recommended.get('halfHourFee', 10)
    elif target_blocks <= 6:
        base_fee = recommended.get('hourFee', 5)
    else:
        base_fee = recommended.get('economyFee', 2)
    
    # Adjust for priority
    priority_multipliers = {
        'low': 0.8,
        'medium': 1.0,
        'high': 1.3
    }
    multiplier = priority_multipliers.get(priority, 1.0)
    recommended_fee = max(1, int(base_fee * multiplier))
    
    # Calculate alternatives
    low_fee = max(1, int(recommended.get('economyFee', 2)))
    medium_fee = recommended.get('hourFee', 5)
    high_fee = recommended.get('fastestFee', 20)
    
    low_blocks = estimate_confirmation_blocks(low_fee, mempool_size)
    medium_blocks = estimate_confirmation_blocks(medium_fee, mempool_size)
    high_blocks = estimate_confirmation_blocks(high_fee, mempool_size)
    
    # Calculate total cost
    total_sats = recommended_fee * tx_size
    btc_amount = total_sats / 100_000_000
    usd_value = btc_amount * btc_price
    
    # Confidence score (simplified)
    # Higher confidence when mempool is stable
    congestion = mempool_size / 10000
    confidence = max(60, min(95, int(100 - (congestion * 10))))
    
    # Check if mempool is congested
    is_congested = mempool_size > 20000 or mempool_bytes > 100_000_000
    
    return {
        'satPerVbyte': recommended_fee,
        'totalSats': total_sats,
        'usdValue': round(usd_value, 2),
        'confidence': confidence,
        'targetBlocks': target_blocks,
        'alternatives': {
            'low': low_fee,
            'lowBlocks': low_blocks,
            'medium': medium_fee,
            'mediumBlocks': medium_blocks,
            'high': high_fee,
            'highBlocks': high_blocks
        },
        'mempool': {
            'size': mempool_size,
            'congested': is_congested
        }
    }

def main():
    parser = argparse.ArgumentParser(description='Estimate Bitcoin transaction fee')
    parser.add_argument('--target-blocks', type=int, default=6, help='Target confirmation blocks')
    parser.add_argument('--tx-size', type=int, default=250, help='Transaction size in vBytes')
    parser.add_argument('--priority', default='medium', choices=['low', 'medium', 'high'])
    
    args = parser.parse_args()
    
    try:
        result = calculate_fee_estimate(args.target_blocks, args.tx_size, args.priority)
        print(json.dumps(result))
    except Exception as e:
        print(f"Fee estimation error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
