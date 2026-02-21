/**
 * File Synchronization Tool
 * A utility that compares two directories and synchronizes files between them,
 * handling errors gracefully.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const crypto = require('crypto');

class FileSyncTool {
  constructor() {
    this.syncStats = {
      copied: 0,
      deleted: 0,
      updated: 0,
      errors: 0,
      skipped: 0
    };
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Calculate MD5 hash of a file for comparison
   */
  getFileHash(filepath) {
    return new Promise((resolve) => {
      try {
        const stream = fs.createReadStream(filepath);
        const hash = crypto.createHash('md5');
        
        stream.on('data', (data) => {
          hash.update(data);
        });
        
        stream.on('end', () => {
          resolve(hash.digest('hex'));
        });
        
        stream.on('error', (error) => {
          console.error(`Error hashing file ${filepath}: ${error.message}`);
          resolve(null);
        });
      } catch (error) {
        console.error(`Error hashing file ${filepath}: ${error.message}`);
        resolve(null);
      }
    });
  }

  /**
   * Get file information (size, modified time, hash)
   */
  async getFileInfo(filepath) {
    try {
      if (!fs.existsSync(filepath)) {
        return null;
      }

      const stat = fs.statSync(filepath);
      const hash = await this.getFileHash(filepath);

      return {
        path: filepath,
        size: stat.size,
        mtime: stat.mtime.getTime(),
        hash: hash
      };
    } catch (error) {
      console.error(`Error getting file info: ${error.message}`);
      return null;
    }
  }

  /**
   * Recursively get all files in a directory
   */
  async getAllFiles(directory, relativeBase = '') {
    const files = {};

    try {
      if (!fs.existsSync(directory)) {
        console.error(`Directory not found: ${directory}`);
        return files;
      }

      const items = fs.readdirSync(directory);

      for (const item of items) {
        const fullPath = path.join(directory, item);
        const relativePath = path.join(relativeBase, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          const subFiles = await this.getAllFiles(fullPath, relativePath);
          Object.assign(files, subFiles);
        } else if (stat.isFile()) {
          const info = await this.getFileInfo(fullPath);
          if (info) {
            files[relativePath.replace(/\\/g, '/')] = info;
          }
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${directory}: ${error.message}`);
    }

    return files;
  }

  /**
   * Compare files in source directory with destination directory
   */
  async compareDirectories(sourceDir, destDir) {
    console.log('\nComparing directories...');
    console.log(`Source: ${sourceDir}`);
    console.log(`Destination: ${destDir}`);

    const sourceFiles = await this.getAllFiles(sourceDir);
    const destFiles = await this.getAllFiles(destDir);

    const comparison = {
      new: [],        // Files only in source
      modified: [],   // Files in both but different
      deleted: [],    // Files only in destination
      unchanged: []   // Files that are identical
    };

    // Check source files
    for (const [relativePath, sourceInfo] of Object.entries(sourceFiles)) {
      if (destFiles[relativePath]) {
        // File exists in both
        if (sourceInfo.hash !== destFiles[relativePath].hash) {
          comparison.modified.push(relativePath);
        } else {
          comparison.unchanged.push(relativePath);
        }
      } else {
        // File only in source
        comparison.new.push(relativePath);
      }
    }

    // Check for files only in destination
    for (const relativePath of Object.keys(destFiles)) {
      if (!sourceFiles[relativePath]) {
        comparison.deleted.push(relativePath);
      }
    }

    return comparison;
  }

  /**
   * Copy file from source to destination
   */
  async copyFile(source, destination) {
    try {
      const dir = path.dirname(destination);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      return new Promise((resolve) => {
        fs.copyFile(source, destination, (error) => {
          if (error) {
            console.error(`Error copying ${source}: ${error.message}`);
            this.syncStats.errors++;
            resolve(false);
          } else {
            this.syncStats.copied++;
            resolve(true);
          }
        });
      });
    } catch (error) {
      console.error(`Error copying file: ${error.message}`);
      this.syncStats.errors++;
      return false;
    }
  }

  /**
   * Delete file
   */
  async deleteFile(filepath) {
    try {
      return new Promise((resolve) => {
        fs.unlink(filepath, (error) => {
          if (error) {
            console.error(`Error deleting ${filepath}: ${error.message}`);
            this.syncStats.errors++;
            resolve(false);
          } else {
            this.syncStats.deleted++;
            resolve(true);
          }
        });
      });
    } catch (error) {
      console.error(`Error deleting file: ${error.message}`);
      this.syncStats.errors++;
      return false;
    }
  }

  /**
   * Synchronize files from source to destination
   */
  async synchronize(sourceDir, destDir, deleteExtra = false, dryRun = false) {
    const comparison = await this.compareDirectories(sourceDir, destDir);

    console.log('\n--- Synchronization Plan ---');
    console.log(`New files to copy:        ${comparison.new.length}`);
    console.log(`Modified files to update: ${comparison.modified.length}`);
    console.log(`Unchanged files:          ${comparison.unchanged.length}`);
    console.log(`Extra files in dest:      ${comparison.deleted.length}`);

    if (dryRun) {
      console.log('\n[DRY RUN MODE] No changes will be made.\n');
    } else {
      console.log('');
    }

    // Copy new files
    for (const relativePath of comparison.new) {
      const source = path.join(sourceDir, relativePath);
      const destination = path.join(destDir, relativePath);
      
      console.log(`[COPY] ${relativePath}`);
      if (!dryRun) {
        await this.copyFile(source, destination);
      }
    }

    // Update modified files
    for (const relativePath of comparison.modified) {
      const source = path.join(sourceDir, relativePath);
      const destination = path.join(destDir, relativePath);
      
      console.log(`[UPDATE] ${relativePath}`);
      if (!dryRun) {
        await this.deleteFile(destination);
        await this.copyFile(source, destination);
        this.syncStats.updated++;
      }
    }

    // Delete extra files if requested
    if (deleteExtra) {
      for (const relativePath of comparison.deleted) {
        const destination = path.join(destDir, relativePath);
        
        console.log(`[DELETE] ${relativePath}`);
        if (!dryRun) {
          await this.deleteFile(destination);
        }
      }
    } else if (comparison.deleted.length > 0) {
      console.log(`\nNote: ${comparison.deleted.length} extra file(s) in destination not deleted. Use --delete to remove them.`);
    }

    this.generateReport();
  }

  /**
   * Generate synchronization report
   */
  generateReport() {
    console.log('\n' + '='.repeat(60));
    console.log('SYNCHRONIZATION REPORT');
    console.log('='.repeat(60));
    console.log(`Files Copied:   ${this.syncStats.copied}`);
    console.log(`Files Updated:  ${this.syncStats.updated}`);
    console.log(`Files Deleted:  ${this.syncStats.deleted}`);
    console.log(`Files Skipped:  ${this.syncStats.skipped}`);
    console.log(`Errors:         ${this.syncStats.errors}`);
    console.log('='.repeat(60) + '\n');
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

  /**
   * Run interactive mode
   */
  async interactiveMode() {
    console.log('='.repeat(60));
    console.log('File Synchronization Tool');
    console.log('='.repeat(60));

    let running = true;

    while (running) {
      console.log('\nOptions:');
      console.log('1. Compare directories');
      console.log('2. Synchronize directories (dry run)');
      console.log('3. Synchronize directories (with changes)');
      console.log('4. Synchronize and delete extra files');
      console.log('5. Exit');

      const choice = await this.prompt('\nEnter your choice (1-5): ');

      switch (choice) {
        case '1': {
          const source = await this.prompt('Enter source directory path: ');
          const dest = await this.prompt('Enter destination directory path: ');
          
          if (fs.existsSync(source) && fs.statSync(source).isDirectory()) {
            const comparison = await this.compareDirectories(source, dest);
            console.log('\n--- Comparison Results ---');
            console.log(`New files:      ${comparison.new.length}`);
            console.log(`Modified files: ${comparison.modified.length}`);
            console.log(`Unchanged:      ${comparison.unchanged.length}`);
            console.log(`Extra files:    ${comparison.deleted.length}`);
          } else {
            console.log('Error: Invalid source directory.');
          }
          break;
        }

        case '2': {
          const source = await this.prompt('Enter source directory path: ');
          const dest = await this.prompt('Enter destination directory path: ');
          
          if (fs.existsSync(source) && fs.statSync(source).isDirectory()) {
            const newTool = new FileSyncTool();
            await newTool.synchronize(source, dest, false, true);
          } else {
            console.log('Error: Invalid source directory.');
          }
          break;
        }

        case '3': {
          const source = await this.prompt('Enter source directory path: ');
          const dest = await this.prompt('Enter destination directory path: ');
          
          if (fs.existsSync(source) && fs.statSync(source).isDirectory()) {
            const newTool = new FileSyncTool();
            await newTool.synchronize(source, dest, false, false);
          } else {
            console.log('Error: Invalid source directory.');
          }
          break;
        }

        case '4': {
          const source = await this.prompt('Enter source directory path: ');
          const dest = await this.prompt('Enter destination directory path: ');
          const confirm = await this.prompt('This will DELETE extra files. Continue? (yes/no): ');
          
          if (confirm.toLowerCase() === 'yes' && fs.existsSync(source) && fs.statSync(source).isDirectory()) {
            const newTool = new FileSyncTool();
            await newTool.synchronize(source, dest, true, false);
          } else {
            console.log('Synchronization cancelled.');
          }
          break;
        }

        case '5':
          console.log('Goodbye!');
          running = false;
          this.rl.close();
          break;

        default:
          console.log('Invalid choice. Please try again.');
      }
    }
  }
}

/**
 * Main entry point
 */
async function main() {
  const tool = new FileSyncTool();
  await tool.interactiveMode();
}

main().catch(console.error);
