import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { getMempoolStats } from './mempool';
import { analyzeTransaction } from './analyzer';
import { estimateFee } from './fee-estimator';
import { startMempoolMonitor } from './monitor';

const program = new Command();

program
  .name('btc-mempool')
  .description('Bitcoin mempool analyzer and fee estimator')
  .version('0.4.2');

program
  .command('mempool')
  .description('Monitor mempool in real-time')
  .option('-r, --refresh <seconds>', 'Refresh interval', '30')
  .option('--no-ui', 'Disable terminal UI, print to stdout')
  .action(async (options) => {
    console.log(chalk.bold.cyan('🔗 Bitcoin Mempool Monitor\n'));
    
    if (options.ui) {
      // Launch blessed terminal UI
      startMempoolMonitor(parseInt(options.refresh));
    } else {
      // Simple polling mode
      const spinner = ora('Fetching mempool data...').start();
      
      setInterval(async () => {
        try {
          const stats = await getMempoolStats();
          spinner.succeed('Updated');
          
          console.log(chalk.bold('\nMempool Stats:'));
          console.log(`  Size: ${chalk.yellow(stats.size.toLocaleString())} transactions`);
          console.log(`  Total Bytes: ${chalk.cyan((stats.bytes / 1_000_000).toFixed(2))} MB`);
          console.log(`  Fee Range: ${chalk.green(stats.minFee)} - ${chalk.red(stats.maxFee)} sat/vB`);
          console.log(`  Median Fee: ${chalk.yellow(stats.medianFee)} sat/vB`);
          console.log(`  Unconfirmed: ${stats.size - stats.confirmedCount}`);
          
          spinner.start('Fetching mempool data...');
        } catch (error) {
          spinner.fail(chalk.red('Failed to fetch data'));
          console.error(error);
        }
      }, parseInt(options.refresh) * 1000);
    }
  });

program
  .command('analyze')
  .description('Analyze a specific transaction')
  .requiredOption('-t, --txid <hash>', 'Transaction ID (hash)')
  .option('-v, --verbose', 'Show detailed analysis')
  .action(async (options) => {
    const spinner = ora('Fetching transaction...').start();
    
    try {
      const analysis = await analyzeTransaction(options.txid);
      spinner.succeed('Analysis complete');
      
      console.log('\n' + chalk.bold('Transaction Analysis:'));
      console.log(`  TXID: ${chalk.dim(analysis.txid)}`);
      console.log(`  Size: ${analysis.size} bytes (${analysis.vsize} vB)`);
      console.log(`  Fee: ${chalk.yellow(analysis.fee)} sats (${chalk.cyan(analysis.feeRate)} sat/vB)`);
      console.log(`  Inputs: ${analysis.inputs.length} | Outputs: ${analysis.outputs.length}`);
      console.log(`  Confirmed: ${analysis.confirmed ? chalk.green('Yes') : chalk.red('No')}`);
      
      if (analysis.patterns.length > 0) {
        console.log('\n' + chalk.bold('Detected Patterns:'));
        analysis.patterns.forEach(p => {
          console.log(`  ${chalk.yellow('→')} ${p}`);
        });
      }
      
      if (options.verbose) {
        console.log('\n' + chalk.bold('Inputs:'));
        analysis.inputs.forEach((input, i) => {
          console.log(`  ${i + 1}. ${input.address} (${input.value} sats)`);
        });
        
        console.log('\n' + chalk.bold('Outputs:'));
        analysis.outputs.forEach((output, i) => {
          console.log(`  ${i + 1}. ${output.address} (${output.value} sats)`);
        });
      }
      
    } catch (error) {
      spinner.fail(chalk.red('Analysis failed'));
      console.error(error);
      process.exit(1);
    }
  });

program
  .command('fee')
  .description('Estimate optimal fee for transaction')
  .option('-b, --target-blocks <number>', 'Target confirmation blocks', '6')
  .option('-s, --size <bytes>', 'Transaction size in vBytes', '250')
  .option('-p, --priority <level>', 'Priority level (low|medium|high)', 'medium')
  .action(async (options) => {
    const spinner = ora('Calculating fee estimate...').start();
    
    try {
      const targetBlocks = parseInt(options.targetBlocks);
      const txSize = parseInt(options.size);
      
      const estimate = await estimateFee({
        targetBlocks,
        txSize,
        priority: options.priority
      });
      
      spinner.succeed('Estimate ready');
      
      console.log('\n' + chalk.bold('Fee Recommendation:'));
      console.log(`  Target: ${targetBlocks} block${targetBlocks > 1 ? 's' : ''} (~${targetBlocks * 10} min)`);
      console.log(`  Recommended Rate: ${chalk.yellow(estimate.satPerVbyte)} sat/vB`);
      console.log(`  Total Fee: ${chalk.cyan(estimate.totalSats)} sats ($${estimate.usdValue.toFixed(2)})`);
      console.log(`  Confidence: ${estimate.confidence}%`);
      
      console.log('\n' + chalk.bold('Alternative Options:'));
      console.log(`  ${chalk.green('Low')}: ${estimate.alternatives.low} sat/vB (~${estimate.alternatives.lowBlocks} blocks)`);
      console.log(`  ${chalk.yellow('Medium')}: ${estimate.alternatives.medium} sat/vB (~${estimate.alternatives.mediumBlocks} blocks)`);
      console.log(`  ${chalk.red('High')}: ${estimate.alternatives.high} sat/vB (~${estimate.alternatives.highBlocks} blocks)`);
      
      if (estimate.mempool.congested) {
        console.log('\n' + chalk.red('⚠ Warning: Mempool is currently congested!'));
      }
      
    } catch (error) {
      spinner.fail(chalk.red('Fee estimation failed'));
      console.error(error);
      process.exit(1);
    }
  });

program.parse();
