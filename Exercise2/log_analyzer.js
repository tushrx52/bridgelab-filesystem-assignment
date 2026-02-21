/**
 * Log File Analyzer
 * A program that reads log files using streams, parses them, and generates
 * a summary report with error counts and statistics.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { Transform } = require('stream');

class LogAnalyzer {
  constructor() {
    this.errorCount = 0;
    this.warningCount = 0;
    this.infoCount = 0;
    this.debugCount = 0;
    this.totalLines = 0;
    this.levelDistribution = {};
    this.errorsByCode = {};
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Parse a log line to extract level and other info
   */
  parseLogLine(line) {
    if (!line.trim()) {
      return null;
    }

    // Pattern 1: [LEVEL]
    const match1 = line.match(/\[(ERROR|INFO|WARNING|DEBUG|WARN)\]/i);
    if (match1) {
      const level = match1[1].toUpperCase();
      return { level, message: line };
    }

    // Pattern 2: LEVEL: message
    const match2 = line.match(/(ERROR|INFO|WARNING|DEBUG|WARN):\s+(.*)/i);
    if (match2) {
      const level = match2[1].toUpperCase();
      return { level, message: match2[2] };
    }

    // Pattern 3: Generic format
    const match3 = line.match(/(ERROR|INFO|WARNING|DEBUG|WARN)/i);
    if (match3) {
      const level = match3[1].toUpperCase();
      return { level, message: line };
    }

    return { level: 'UNKNOWN', message: line };
  }

  /**
   * Analyze a log file using streams
   */
  analyzeFile(filepath) {
    return new Promise((resolve) => {
      try {
        if (!fs.existsSync(filepath)) {
          console.log(`Error: File '${filepath}' not found.`);
          resolve(false);
          return;
        }

        const rl = readline.createInterface({
          input: fs.createReadStream(filepath),
          crlfDelay: Infinity
        });

        rl.on('line', (line) => {
          this.totalLines++;
          const parsed = this.parseLogLine(line);

          if (parsed) {
            const level = parsed.level;

            // Update distribution
            this.levelDistribution[level] = (this.levelDistribution[level] || 0) + 1;

            // Count by level
            if (level === 'ERROR' || level === 'ERR') {
              this.errorCount++;
              // Extract error code
              const errorMatch = parsed.message.match(/(ERROR|Error)\s+(\d+)/);
              if (errorMatch) {
                const errorCode = errorMatch[2];
                this.errorsByCode[errorCode] = (this.errorsByCode[errorCode] || 0) + 1;
              }
            } else if (level === 'WARNING' || level === 'WARN') {
              this.warningCount++;
            } else if (level === 'INFO') {
              this.infoCount++;
            } else if (level === 'DEBUG') {
              this.debugCount++;
            }
          }
        });

        rl.on('close', () => {
          resolve(true);
        });

        rl.on('error', (error) => {
          console.log(`Error analyzing file: ${error.message}`);
          resolve(false);
        });
      } catch (error) {
        console.log(`Error analyzing file: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Generate and display the analysis report
   */
  generateReport() {
    console.log('\n' + '='.repeat(60));
    console.log('LOG FILE ANALYSIS REPORT');
    console.log('='.repeat(60));

    console.log(`\nTotal Lines Processed: ${this.totalLines}`);
    console.log(`Analysis Timestamp: ${new Date().toLocaleString()}`);

    console.log('\n--- LOG LEVEL SUMMARY ---');
    console.log(`Errors:   ${String(this.errorCount).padStart(6)}`);
    console.log(`Warnings: ${String(this.warningCount).padStart(6)}`);
    console.log(`Info:     ${String(this.infoCount).padStart(6)}`);
    console.log(`Debug:    ${String(this.debugCount).padStart(6)}`);

    console.log('\n--- DETAILED LEVEL DISTRIBUTION ---');
    const sortedLevels = Object.keys(this.levelDistribution).sort();
    
    sortedLevels.forEach(level => {
      const count = this.levelDistribution[level];
      const percentage = this.totalLines > 0 ? (count / this.totalLines * 100) : 0;
      const barLength = Math.floor(percentage / 2);
      const bar = '█'.repeat(barLength);
      console.log(`${level.padStart(10)}: ${String(count).padStart(6)} (${percentage.toFixed(2).padStart(6)}%) ${bar}`);
    });

    if (Object.keys(this.errorsByCode).length > 0) {
      console.log('\n--- ERROR CODES ---');
      const sortedErrors = Object.entries(this.errorsByCode)
        .sort((a, b) => b[1] - a[1]);
      
      sortedErrors.forEach(([code, count]) => {
        console.log(`Error ${code}: ${count} occurrence(s)`);
      });
    }

    const errorRate = this.totalLines > 0 ? (this.errorCount / this.totalLines * 100) : 0;
    console.log(`\n--- STATISTICS ---`);
    console.log(`Error Rate: ${errorRate.toFixed(2)}%`);
    console.log(`Critical Status: ${errorRate > 5 ? '⚠️  HIGH' : '✓ NORMAL'}`);

    console.log('\n' + '='.repeat(60) + '\n');

    return {
      totalLines: this.totalLines,
      errorCount: this.errorCount,
      warningCount: this.warningCount,
      infoCount: this.infoCount,
      debugCount: this.debugCount,
      errorRate: errorRate.toFixed(2),
      errorsByCode: this.errorsByCode
    };
  }

  /**
   * Analyze all log files in a directory
   */
  analyzeMultipleFiles(directory) {
    return new Promise((resolve) => {
      try {
        if (!fs.statSync(directory).isDirectory()) {
          console.log(`Error: '${directory}' is not a valid directory.`);
          resolve(false);
          return;
        }

        const files = fs.readdirSync(directory);
        const logFiles = files.filter(f => f.endsWith('.log') || f.startsWith('log'));

        if (logFiles.length === 0) {
          console.log(`No log files found in '${directory}'`);
          resolve(false);
          return;
        }

        console.log(`Found ${logFiles.length} log file(s). Analyzing...`);

        let completed = 0;
        logFiles.forEach(async (logFile) => {
          const filepath = path.join(directory, logFile);
          process.stdout.write(`Analyzing: ${logFile}... `);
          const result = await this.analyzeFile(filepath);
          console.log(result ? '✓' : '✗');
          
          completed++;
          if (completed === logFiles.length) {
            resolve(true);
          }
        });
      } catch (error) {
        console.log(`Error analyzing directory: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Prompt user for input
   */
  prompt(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }
}

/**
 * Create a sample log file for testing
 */
function createSampleLog(filepath) {
  return new Promise((resolve) => {
    const sampleContent = `[INFO] Application started
[DEBUG] Loading configuration from config.ini
[INFO] Database connection established
[WARNING] Deprecated API call detected
[ERROR] Error 404: Resource not found
[ERROR] Error 500: Internal server error
[INFO] Processing request #1001
[DEBUG] Cache hit for user profile
[WARNING] Memory usage above 80%
[ERROR] Error 503: Service unavailable
[INFO] Request completed successfully
[DEBUG] Cleaning up temporary files
[INFO] Backup completed
[WARNING] Slow query detected: 2.5s
[ERROR] Error 401: Authentication failed
[INFO] System health check passed
`;

    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filepath, sampleContent);
    console.log(`Sample log file created: ${filepath}`);
    resolve();
  });
}

/**
 * Main entry point
 */
async function main() {
  console.log('='.repeat(60));
  console.log('LOG FILE ANALYZER');
  console.log('='.repeat(60));

  const analyzer = new LogAnalyzer();
  let running = true;

  while (running) {
    console.log('\nOptions:');
    console.log('1. Analyze a single log file');
    console.log('2. Analyze multiple log files in a directory');
    console.log('3. Create and analyze sample log file');
    console.log('4. Exit');

    const choice = await analyzer.prompt('\nEnter your choice (1-4): ');

    switch (choice) {
      case '1': {
        const filepath = await analyzer.prompt('Enter log file path: ');
        const newAnalyzer = new LogAnalyzer();
        if (await newAnalyzer.analyzeFile(filepath)) {
          newAnalyzer.generateReport();
        }
        break;
      }

      case '2': {
        const directory = await analyzer.prompt('Enter directory path: ');
        const newAnalyzer = new LogAnalyzer();
        if (await newAnalyzer.analyzeMultipleFiles(directory)) {
          newAnalyzer.generateReport();
        }
        break;
      }

      case '3': {
        let filepath = await analyzer.prompt('Enter path for sample log file: ');
        if (!filepath.endsWith('.log')) {
          filepath += '.log';
        }
        await createSampleLog(filepath);
        const newAnalyzer = new LogAnalyzer();
        if (await newAnalyzer.analyzeFile(filepath)) {
          newAnalyzer.generateReport();
        }
        break;
      }

      case '4':
        console.log('Goodbye!');
        running = false;
        analyzer.rl.close();
        break;

      default:
        console.log('Invalid choice. Please try again.');
    }
  }
}

main().catch(console.error);
