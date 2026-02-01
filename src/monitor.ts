import blessed from 'blessed';
import chalk from 'chalk';
import { getMempoolStats, getMempoolFeeDistribution } from './mempool';

export function startMempoolMonitor(refreshInterval: number) {
  const screen = blessed.screen({
    smartCSR: true,
    title: 'Bitcoin Mempool Monitor'
  });

  // Header box
  const header = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: 3,
    content: ' {bold}{cyan-fg}₿ Bitcoin Mempool Monitor{/cyan-fg}{/bold}',
    tags: true,
    border: {
      type: 'line'
    },
    style: {
      border: {
        fg: 'cyan'
      }
    }
  });

  // Stats box
  const statsBox = blessed.box({
    top: 3,
    left: 0,
    width: '50%',
    height: 12,
    label: ' Mempool Stats ',
    content: 'Loading...',
    tags: true,
    border: {
      type: 'line'
    },
    style: {
      border: {
        fg: 'green'
      }
    }
  });

  // Fee box
  const feeBox = blessed.box({
    top: 3,
    left: '50%',
    width: '50%',
    height: 12,
    label: ' Fee Rates ',
    content: 'Loading...',
    tags: true,
    border: {
      type: 'line'
    },
    style: {
      border: {
        fg: 'yellow'
      }
    }
  });

  // Log box
  const logBox = blessed.log({
    top: 15,
    left: 0,
    width: '100%',
    height: '100%-15',
    label: ' Activity Log ',
    tags: true,
    border: {
      type: 'line'
    },
    style: {
      border: {
        fg: 'white'
      }
    },
    scrollable: true,
    mouse: true,
    keys: true
  });

  screen.append(header);
  screen.append(statsBox);
  screen.append(feeBox);
  screen.append(logBox);

  // Quit on Escape, q, or Control-C
  screen.key(['escape', 'q', 'C-c'], () => {
    return process.exit(0);
  });

  // Update function
  async function update() {
    try {
      const stats = await getMempoolStats();
      const distribution = await getMempoolFeeDistribution();
      
      // Update stats box
      statsBox.setContent(
        `  Size: {yellow-fg}${stats.size.toLocaleString()}{/yellow-fg} transactions\n` +
        `  Total Bytes: {cyan-fg}${(stats.bytes / 1_000_000).toFixed(2)}{/cyan-fg} MB\n` +
        `  Memory Usage: {green-fg}${(stats.usage / 1_000_000).toFixed(2)}{/green-fg} MB\n` +
        `  Total Fees: {yellow-fg}${(stats.totalFees / 100_000_000).toFixed(4)}{/yellow-fg} BTC\n` +
        `  \n` +
        `  Last Updated: ${new Date().toLocaleTimeString()}`
      );
      
      // Update fee box with distribution
      const feeEntries = Object.entries(distribution)
        .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))
        .slice(0, 8);
      
      let feeContent = `  Min Fee: {green-fg}${stats.minFee}{/green-fg} sat/vB\n`;
      feeContent += `  Median: {yellow-fg}${stats.medianFee}{/yellow-fg} sat/vB\n`;
      feeContent += `  Max Fee: {red-fg}${stats.maxFee}{/red-fg} sat/vB\n\n`;
      feeContent += `  {bold}Fee Distribution:{/bold}\n`;
      
      feeEntries.forEach(([fee, count]) => {
        const bar = '█'.repeat(Math.min(20, Math.floor(count / 10)));
        feeContent += `  ${fee.padStart(4)} sat/vB: ${bar}\n`;
      });
      
      feeBox.setContent(feeContent);
      
      // Log update
      logBox.log(`[${new Date().toLocaleTimeString()}] Updated - ${stats.size} txs @ ${stats.medianFee} sat/vB`);
      
    } catch (error) {
      logBox.log(`{red-fg}[ERROR] ${error}{/red-fg}`);
    }
    
    screen.render();
  }

  // Initial update
  update();
  
  // Set interval for updates
  setInterval(update, refreshInterval * 1000);
  
  screen.render();
}
