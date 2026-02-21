/**
 * File Manager Application
 * A command-line utility for basic file operations including:
 * - Read file contents
 * - Write to files
 * - Copy files
 * - Delete files
 * - List directory contents
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

class FileManager {
  constructor() {
    this.currentDir = process.cwd();
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Read and display file contents
   */
  readFile(filepath) {
    return new Promise((resolve) => {
      try {
        if (!fs.existsSync(filepath)) {
          console.log(`Error: File '${filepath}' not found.`);
          resolve(false);
          return;
        }

        const contents = fs.readFileSync(filepath, 'utf-8');
        console.log(`\n--- Contents of ${filepath} ---`);
        console.log(contents);
        console.log('--- End of file ---\n');
        resolve(true);
      } catch (error) {
        console.log(`Error reading file: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Write content to a file
   */
  writeFile(filepath, content, append = false) {
    return new Promise((resolve) => {
      try {
        const mode = append ? 'a' : 'w';
        const data = append ? content : content;
        
        if (append) {
          fs.appendFileSync(filepath, data);
        } else {
          fs.writeFileSync(filepath, data);
        }

        const action = append ? 'appended to' : 'written to';
        console.log(`Content successfully ${action} '${filepath}'`);
        resolve(true);
      } catch (error) {
        console.log(`Error writing to file: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Copy a file from source to destination
   */
  copyFile(source, destination) {
    return new Promise((resolve) => {
      try {
        if (!fs.existsSync(source)) {
          console.log(`Error: Source file '${source}' not found.`);
          resolve(false);
          return;
        }

        fs.copyFileSync(source, destination);
        console.log(`File '${source}' copied to '${destination}' successfully.`);
        resolve(true);
      } catch (error) {
        console.log(`Error copying file: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * Delete a file
   */
  deleteFile(filepath) {
    return new Promise((resolve) => {
      try {
        if (!fs.existsSync(filepath)) {
          console.log(`Error: File '${filepath}' not found.`);
          resolve(false);
          return;
        }

        fs.unlinkSync(filepath);
        console.log(`File '${filepath}' deleted successfully.`);
        resolve(true);
      } catch (error) {
        console.log(`Error deleting file: ${error.message}`);
        resolve(false);
      }
    });
  }

  /**
   * List contents of a directory
   */
  listDirectory(directory = null) {
    return new Promise((resolve) => {
      try {
        const targetDir = directory || this.currentDir;

        if (!fs.statSync(targetDir).isDirectory()) {
          console.log(`Error: '${targetDir}' is not a valid directory.`);
          resolve(false);
          return;
        }

        console.log(`\n--- Contents of ${targetDir} ---`);
        const items = fs.readdirSync(targetDir).sort();

        if (items.length === 0) {
          console.log('Directory is empty.');
        } else {
          items.forEach(item => {
            const fullPath = path.join(targetDir, item);
            const stat = fs.statSync(fullPath);
            
            if (stat.isDirectory()) {
              console.log(`[DIR]  ${item}`);
            } else {
              const size = stat.size;
              console.log(`[FILE] ${item} (${size} bytes)`);
            }
          });
        }

        console.log('--- End of listing ---\n');
        resolve(true);
      } catch (error) {
        console.log(`Error listing directory: ${error.message}`);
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

  /**
   * Run the file manager in interactive mode
   */
  async interactiveMode() {
    console.log('='.repeat(50));
    console.log('File Manager Application');
    console.log('='.repeat(50));

    let running = true;

    while (running) {
      console.log('\nOptions:');
      console.log('1. Read file');
      console.log('2. Write to file');
      console.log('3. Append to file');
      console.log('4. Copy file');
      console.log('5. Delete file');
      console.log('6. List directory');
      console.log('7. Change directory');
      console.log('8. Exit');

      const choice = await this.prompt('\nEnter your choice (1-8): ');

      switch (choice) {
        case '1':
          const readPath = await this.prompt('Enter file path to read: ');
          await this.readFile(readPath);
          break;

        case '2':
          const writePath = await this.prompt('Enter file path to write: ');
          const writeContent = await this.prompt('Enter content to write: ');
          await this.writeFile(writePath, writeContent + '\n');
          break;

        case '3':
          const appendPath = await this.prompt('Enter file path to append: ');
          const appendContent = await this.prompt('Enter content to append: ');
          await this.writeFile(appendPath, appendContent + '\n', true);
          break;

        case '4':
          const source = await this.prompt('Enter source file path: ');
          const destination = await this.prompt('Enter destination file path: ');
          await this.copyFile(source, destination);
          break;

        case '5':
          const deletePath = await this.prompt('Enter file path to delete: ');
          const confirm = await this.prompt(`Are you sure you want to delete '${deletePath}'? (yes/no): `);
          if (confirm.toLowerCase() === 'yes') {
            await this.deleteFile(deletePath);
          }
          break;

        case '6':
          const dirPath = await this.prompt('Enter directory path (or press Enter for current): ');
          await this.listDirectory(dirPath || null);
          break;

        case '7':
          const newDir = await this.prompt('Enter new directory path: ');
          if (fs.statSync(newDir).isDirectory()) {
            process.chdir(newDir);
            this.currentDir = newDir;
            console.log(`Changed directory to: ${newDir}`);
          } else {
            console.log(`Error: '${newDir}' is not a valid directory.`);
          }
          break;

        case '8':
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

// Main entry point
async function main() {
  const fm = new FileManager();
  await fm.interactiveMode();
}

main().catch(console.error);
