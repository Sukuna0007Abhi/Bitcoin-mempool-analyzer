import axios from 'axios';

export interface MempoolStats {
  size: number;
  bytes: number;
  usage: number;
  minFee: number;
  maxFee: number;
  medianFee: number;
  confirmedCount: number;
  totalFees: number;
}

// Using mempool.space public API (free, no auth needed)
const MEMPOOL_API = 'https://mempool.space/api';

export async function getMempoolStats(): Promise<MempoolStats> {
  try {
    // Fetch mempool info
    const mempoolRes = await axios.get(`${MEMPOOL_API}/mempool`);
    const feesRes = await axios.get(`${MEMPOOL_API}/v1/fees/recommended`);
    
    const mempool = mempoolRes.data;
    const fees = feesRes.data;
    
    return {
      size: mempool.count || 0,
      bytes: mempool.vsize || 0,
      usage: mempool.usage || 0,
      minFee: fees.minimumFee || 1,
      maxFee: fees.fastestFee || 1,
      medianFee: fees.hourFee || 1,
      confirmedCount: 0, // Not directly available
      totalFees: mempool.total_fee || 0
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Failed to fetch mempool data: ${error.message}`);
    }
    throw error;
  }
}

export async function getMempoolFeeDistribution(): Promise<Record<number, number>> {
  try {
    // Get fee histogram
    const res = await axios.get(`${MEMPOOL_API}/mempool/fees`);
    
    // Response format: array where index is fee rate, value is count
    const distribution: Record<number, number> = {};
    res.data.forEach((count: number, fee: number) => {
      if (count > 0) {
        distribution[fee] = count;
      }
    });
    
    return distribution;
  } catch (error) {
    return {};
  }
}

export async function getBlockHeight(): Promise<number> {
  try {
    const res = await axios.get(`${MEMPOOL_API}/blocks/tip/height`);
    return res.data;
  } catch (error) {
    return 0;
  }
}
