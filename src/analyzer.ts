import { spawn } from 'child_process';
import * as path from 'path';

export interface TransactionAnalysis {
  txid: string;
  size: number;
  vsize: number;
  weight: number;
  fee: number;
  feeRate: number;
  confirmed: boolean;
  blockHeight?: number;
  inputs: TxInput[];
  outputs: TxOutput[];
  patterns: string[];
  score: number;
}

export interface TxInput {
  txid: string;
  vout: number;
  address: string;
  value: number;
}

export interface TxOutput {
  address: string;
  value: number;
  scriptType: string;
}

export async function analyzeTransaction(txid: string): Promise<TransactionAnalysis> {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, '..', 'python', 'tx_analyzer.py');
    
    const args = [pythonScript, '--txid', txid];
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
        reject(new Error(`Analysis failed: ${stderr}`));
        return;
      }

      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse analysis result: ${error}`));
      }
    });

    process.on('error', (error) => {
      reject(new Error(`Failed to start analysis: ${error.message}`));
    });
  });
}
