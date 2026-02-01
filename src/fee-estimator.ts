import { spawn } from 'child_process';
import * as path from 'path';

export interface FeeEstimateOptions {
  targetBlocks: number;
  txSize: number;
  priority: string;
}

export interface FeeEstimate {
  satPerVbyte: number;
  totalSats: number;
  usdValue: number;
  confidence: number;
  targetBlocks: number;
  alternatives: {
    low: number;
    lowBlocks: number;
    medium: number;
    mediumBlocks: number;
    high: number;
    highBlocks: number;
  };
  mempool: {
    size: number;
    congested: boolean;
  };
}

export async function estimateFee(options: FeeEstimateOptions): Promise<FeeEstimate> {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, '..', 'python', 'fee_estimator.py');
    
    const args = [
      pythonScript,
      '--target-blocks', options.targetBlocks.toString(),
      '--tx-size', options.txSize.toString(),
      '--priority', options.priority
    ];

    const process = spawn('python', args);
    
    let stdout = '';
    let stderr = '';

    process.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    process.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    process.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Fee estimation failed: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse fee estimate: ${error}`));
      }
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start fee estimator: ${error.message}`));
    });
  });
}
