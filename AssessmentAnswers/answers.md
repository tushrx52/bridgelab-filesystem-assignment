# File Operations - Assessment Questions & Answers

## 1. What is the difference between synchronous and asynchronous file operations?

### Synchronous Operations
- **Blocking**: The execution waits for the operation to complete before moving to the next line
- **Performance**: Can block the entire application, especially with large files or slow I/O
- **Simplicity**: Easier to write and understand
- **Use Case**: Small scripts, CLI tools where performance isn't critical

**Example:**
```javascript
const fs = require('fs');

// Synchronous - blocks execution
const data = fs.readFileSync('file.txt', 'utf8');
console.log(data); // Executed only after file is read
console.log('Next line');
```

### Asynchronous Operations
- **Non-blocking**: Execution continues while the operation happens in the background
- **Performance**: Better for server applications, doesn't block other operations
- **Complexity**: Requires callbacks, promises, or async/await
- **Use Case**: Web servers, production applications, real-time systems

**Example:**
```javascript
const fs = require('fs');

// Asynchronous - non-blocking
fs.readFile('file.txt', 'utf8', (error, data) => {
  if (error) throw error;
  console.log(data); // Executed when file is read
});
console.log('Next line'); // Executed immediately
```

### Key Differences Table
| Feature | Synchronous | Asynchronous |
|---------|-------------|--------------|
| Blocking | Yes | No |
| Server Performance | Poor | Excellent |
| Code Complexity | Simple | Complex (callbacks/promises) |
| Error Handling | Try-catch | Error parameter/promise catch |
| Scalability | Low | High |
| Best For | Scripts, CLI | Web servers, production |

---

## 2. When should you use file streams instead of reading the entire file?

### Use Streams When:

1. **Large Files**
   - Reading a 1GB log file into memory at once is wasteful
   - Streams process data in chunks (typically 64KB)

2. **Real-time Processing**
   - Processing data as it arrives without waiting for the entire file
   - Example: Real-time log analysis

3. **Limited Memory**
   - Embedded systems or memory-constrained environments
   - IoT devices with limited RAM

4. **Piping Data**
   - Transforming and passing data through multiple operations
   - Example: Compress file while sending over network

5. **Network Efficiency**
   - Sending files over network without loading entire file
   - Better bandwidth utilization

### Comparison

**Without Streams (Bad for large files):**
```javascript
// Loads entire 500MB file into memory
fs.readFile('large-file.log', 'utf8', (error, data) => {
  if (error) throw error;
  console.log(data); // All 500MB in RAM
});
```

**With Streams (Efficient):**
```javascript
// Processes file in chunks (default 64KB)
const stream = fs.createReadStream('large-file.log', 'utf8');

stream.on('data', (chunk) => {
  console.log(`Chunk: ${chunk.length} bytes`);
  // Process one chunk at a time
});

stream.on('end', () => {
  console.log('File processing complete');
});

stream.on('error', (error) => {
  console.error('Stream error:', error);
});
```

### Real-World Example: Pipe a Large File
```javascript
const fs = require('fs');
const zlib = require('zlib');

// Compress a large file efficiently
fs.createReadStream('large-file.txt')
  .pipe(zlib.createGzip())
  .pipe(fs.createWriteStream('large-file.txt.gz'));
```

---

## 3. Explain the purpose of the 'utf8' encoding parameter in file operations

### What is UTF-8?
- **UTF-8**: Universal Text Format with 8-bit encoding
- Variable-length character encoding (1-4 bytes per character)
- Supports all Unicode characters (emojis, international text, etc.)
- Most common encoding for text files globally

### Why Use 'utf8' Parameter?

1. **Text Conversion**
   - Files are stored as binary (bytes) on disk
   - UTF-8 parameter tells Node.js to convert bytes → readable text

2. **Character Support**
   - English: 1 byte per character
   - Accents, Chinese, Arabic: 2-4 bytes per character
   - UTF-8 handles all automatically

3. **Consistency**
   - Without encoding: Returns Buffer object (raw bytes)
   - With 'utf8': Returns readable string

### Example

```javascript
const fs = require('fs');

// Without encoding parameter - returns Buffer
const bufferData = fs.readFileSync('file.txt');
console.log(bufferData); // Output: <Buffer 48 65 6c 6c 6f ...>

// With 'utf8' encoding - returns readable string
const textData = fs.readFileSync('file.txt', 'utf8');
console.log(textData); // Output: Hello World

// International text example
const content = 'Hello 世界 🌍 مرحبا'; // English, Chinese, emoji, Arabic
fs.writeFileSync('intl.txt', content, 'utf8');
const read = fs.readFileSync('intl.txt', 'utf8');
console.log(read); // Output: Hello 世界 🌍 مرحبا
```

### Common Encodings
```javascript
fs.readFileSync('file.txt', 'utf8');      // Text files (recommended)
fs.readFileSync('file.txt', 'ascii');     // Legacy ASCII text
fs.readFileSync('file.txt', 'latin1');    // Western European
fs.readFileSync('file.txt', 'base64');    // Encoded binary data
fs.readFileSync('file.txt');              // No encoding: returns Buffer
```

---

## 4. What are the common error codes in file system operations and what do they mean?

### Common Error Codes (POSIX)

| Code | Meaning | Solution |
|------|---------|----------|
| **ENOENT** | File/directory not found | Check file path, verify file exists |
| **EACCES** | Permission denied | Change file permissions, run with elevated privileges |
| **EISDIR** | Path is a directory, not a file | Check if path is a file first |
| **ENOTDIR** | Path component is not a directory | Verify parent path exists and is a directory |
| **EEXIST** | File/directory already exists | Handle overwrite or use different name |
| **EPERM** | Operation not permitted | Check file locks, close files first |
| **EMFILE** | Too many open files | Close unused file handles |
| **ENOSPC** | No space left on device | Free up disk space |
| **EINVAL** | Invalid argument | Verify parameters are valid |

### Example: Handling Common Errors

```javascript
const fs = require('fs');

function safeReadFile(filepath) {
  try {
    const data = fs.readFileSync(filepath, 'utf8');
    return data;
  } catch (error) {
    switch (error.code) {
      case 'ENOENT':
        console.error(`Error: File '${filepath}' not found`);
        break;
      
      case 'EACCES':
        console.error(`Error: Permission denied for '${filepath}'`);
        break;
      
      case 'EISDIR':
        console.error(`Error: '${filepath}' is a directory, not a file`);
        break;
      
      case 'EMFILE':
        console.error('Error: Too many open files. Close some first.');
        break;
      
      default:
        console.error(`Unexpected error: ${error.message}`);
    }
    return null;
  }
}

// Usage
const content = safeReadFile('data.txt');
```

### Asynchronous Error Handling

```javascript
const fs = require('fs');

fs.readFile('file.txt', 'utf8', (error, data) => {
  if (error) {
    if (error.code === 'ENOENT') {
      console.error('File not found. Creating new file...');
      fs.writeFileSync('file.txt', 'default content');
    } else {
      console.error(`File operation error: ${error.message}`);
    }
    return;
  }
  
  console.log('File contents:', data);
});
```

---

## 5. How would you safely delete a directory with all its contents?

### Methods for Safe Directory Deletion

### Method 1: Using fs.rmSync (Node.js 14.14.0+) - RECOMMENDED
```javascript
const fs = require('fs');

function safeDeleteDirectory(dirPath) {
  try {
    if (fs.existsSync(dirPath)) {
      // recursive: true - deletes directory and all contents
      // force: true - ignores errors if directory doesn't exist
      fs.rmSync(dirPath, { recursive: true, force: true });
      console.log(`Directory '${dirPath}' deleted successfully`);
    } else {
      console.log(`Directory '${dirPath}' does not exist`);
    }
  } catch (error) {
    console.error(`Error deleting directory: ${error.message}`);
  }
}

safeDeleteDirectory('./temp');
```

### Method 2: Using fs.rm (Async - Node.js 14.14.0+) - BEST FOR SERVERS
```javascript
const fs = require('fs').promises;

async function safeDeleteDirectoryAsync(dirPath) {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
    console.log(`Directory '${dirPath}' deleted successfully`);
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log(`Directory '${dirPath}' does not exist`);
    } else {
      console.error(`Error deleting directory: ${error.message}`);
    }
  }
}

safeDeleteDirectoryAsync('./temp');
```

### Method 3: Recursive Manual Deletion (Compatible with older Node.js)
```javascript
const fs = require('fs');
const path = require('path');

function safeDeleteDirectoryRecursive(dirPath) {
  try {
    if (fs.existsSync(dirPath)) {
      fs.readdirSync(dirPath).forEach(file => {
        const currentPath = path.join(dirPath, file);
        
        if (fs.lstatSync(currentPath).isDirectory()) {
          // Recursively delete subdirectories
          safeDeleteDirectoryRecursive(currentPath);
        } else {
          // Delete file
          fs.unlinkSync(currentPath);
        }
      });
      
      // Delete empty directory
      fs.rmdirSync(dirPath);
      console.log(`Directory '${dirPath}' deleted successfully`);
    }
  } catch (error) {
    console.error(`Error deleting directory: ${error.message}`);
  }
}

safeDeleteDirectoryRecursive('./temp');
```

### Method 4: Using a Safe Wrapper with Validation
```javascript
const fs = require('fs');
const path = require('path');

function isSafeToDelete(dirPath) {
  // Safety checks
  const absolutePath = path.resolve(dirPath);
  const parentDir = path.dirname(absolutePath);
  
  // Don't allow deletion of:
  // - System directories
  // - Parent directories
  // - Root directory
  
  const forbiddenPaths = [
    '/',
    'C:\\',
    process.env.HOME,
    '/home',
    '/var',
    '/etc'
  ];
  
  if (forbiddenPaths.some(forbidden => absolutePath === forbidden)) {
    return false;
  }
  
  return true;
}

function safeDeleteDirectory(dirPath) {
  try {
    if (!isSafeToDelete(dirPath)) {
      console.error(`Cannot delete: '${dirPath}' is a system directory`);
      return false;
    }
    
    if (!fs.existsSync(dirPath)) {
      console.warn(`Directory '${dirPath}' does not exist`);
      return false;
    }
    
    fs.rmSync(dirPath, { recursive: true, force: true });
    console.log(`Directory '${dirPath}' deleted successfully`);
    return true;
  } catch (error) {
    console.error(`Error deleting directory: ${error.message}`);
    return false;
  }
}

// Safe usage
safeDeleteDirectory('./temp-dir');
```

### Best Practices Checklist
✓ Check if directory exists before deletion  
✓ Handle errors gracefully  
✓ Use `recursive: true` to delete contents  
✓ Add safety checks to prevent accidental deletion  
✓ Use async version for server applications  
✓ Log deletion activities for audit trail  

---

## 6. Explain the concept of piping in streams with an example

### What is Piping?
**Piping** connects the output of one stream (source) directly to the input of another stream (destination), passing data through intermediate transforms if needed.

**Key Benefits:**
- Memory efficient (doesn't load entire file)
- Automatic backpressure handling
- Chain multiple operations elegantly
- Better performance for large data

### Basic Pipe Structure
```
Source Stream → Pipe → Destination Stream
```

### Simple Example: Copy a File

```javascript
const fs = require('fs');

// Without piping (loads entire file into memory)
fs.readFile('source.txt', (err, data) => {
  if (err) throw err;
  fs.writeFile('destination.txt', data, (err) => {
    if (err) throw err;
    console.log('File copied');
  });
});

// With piping (streams data in chunks)
fs.createReadStream('source.txt')
  .pipe(fs.createWriteStream('destination.txt'))
  .on('finish', () => {
    console.log('File copied');
  })
  .on('error', (error) => {
    console.error('Pipe error:', error);
  });
```

### Complex Example: Compress and Send File

```javascript
const fs = require('fs');
const zlib = require('zlib');

// Read large file → Compress → Send to client (in a server)
fs.createReadStream('large-file.txt')
  .pipe(zlib.createGzip())           // Compress
  .pipe(fs.createWriteStream('large-file.txt.gz'))
  .on('finish', () => {
    console.log('File compressed');
  })
  .on('error', (error) => {
    console.error('Compression error:', error);
  });
```

### Transform Stream Example: Convert to Uppercase

```javascript
const fs = require('fs');
const { Transform } = require('stream');

// Create custom transform stream
const uppercaseTransform = new Transform({
  transform(chunk, encoding, callback) {
    this.push(chunk.toString().toUpperCase());
    callback();
  }
});

// Use the transform in a pipe
fs.createReadStream('input.txt', 'utf8')
  .pipe(uppercaseTransform)
  .pipe(fs.createWriteStream('output.txt'))
  .on('finish', () => {
    console.log('Text converted to uppercase');
  });
```

### Web Server Example: Stream Large File to Client

```javascript
const http = require('http');
const fs = require('fs');

http.createServer((req, res) => {
  // Stream large video file to client
  const videoStream = fs.createReadStream('large-video.mp4');
  
  res.writeHead(200, { 'Content-Type': 'video/mp4' });
  
  // Pipe automatically handles backpressure
  videoStream.pipe(res)
    .on('error', (error) => {
      console.error('Stream error:', error);
      res.statusCode = 500;
      res.end('Server error');
    });
}).listen(3000);
```

### Piping with Error Handling

```javascript
const fs = require('fs');

fs.createReadStream('source.txt')
  .on('error', (error) => {
    console.error('Read stream error:', error);
  })
  .pipe(fs.createWriteStream('destination.txt'))
  .on('error', (error) => {
    console.error('Write stream error:', error);
  })
  .on('finish', () => {
    console.log('Pipe completed successfully');
  });
```

### Benefits of Piping
| Feature | Without Pipe | With Pipe |
|---------|-------------|----------|
| Memory Usage | Loads entire file | Constant (chunk size) |
| Speed | Slower | Faster |
| Scalability | Poor | Excellent |
| Code Readability | Complex | Clean & readable |
| Backpressure | Manual handling | Automatic |

---

## 7. Why is it important to handle errors in file operations?

### Reasons for Error Handling

### 1. **Prevent Application Crashes**
```javascript
// Without error handling - CRASHES
const data = fs.readFileSync('missing.txt', 'utf8');

// With error handling - SAFE
try {
  const data = fs.readFileSync('missing.txt', 'utf8');
} catch (error) {
  console.log('File not found, using default data');
  const data = 'default content';
}
```

### 2. **Data Integrity & Loss Prevention**
```javascript
// Without error handling - DATA LOSS
fs.writeFile('data.txt', 'important data', (err) => {
  console.log('Write complete'); // Never checks if write succeeded
});

// With error handling - SAFE
fs.writeFile('data.txt', 'important data', (err) => {
  if (err) {
    console.error('Failed to save data:', err.message);
    // Can retry, notify user, log to database
  } else {
    console.log('Data saved successfully');
  }
});
```

### 3. **Handle Different Scenarios Appropriately**
```javascript
function readConfigFile(filepath) {
  try {
    return JSON.parse(fs.readFileSync(filepath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('Config file not found, creating default...');
      const defaultConfig = { timeout: 5000, retries: 3 };
      fs.writeFileSync(filepath, JSON.stringify(defaultConfig));
      return defaultConfig;
    } else if (error instanceof SyntaxError) {
      console.error('Invalid JSON in config file');
      return { timeout: 5000 }; // Fallback config
    } else {
      throw error; // Unknown error
    }
  }
}
```

### 4. **Graceful Degradation**
```javascript
async function loadUserData(userId) {
  try {
    const data = await fs.promises.readFile(`users/${userId}.json`, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // Instead of crashing, use cached data
    console.warn(`Failed to load user ${userId}, using cache`);
    return getCachedUserData(userId);
  }
}
```

### 5. **Permission & Access Issues**
```javascript
fs.readFile('/etc/shadow', 'utf8', (error, data) => {
  if (error) {
    if (error.code === 'EACCES') {
      console.error('Permission denied. Run with elevated privileges.');
    } else if (error.code === 'ENOENT') {
      console.error('File not found');
    }
    return;
  }
  console.log(data);
});
```

### 6. **Resource Cleanup**
```javascript
const stream = fs.createReadStream('large-file.txt');

stream.on('error', (error) => {
  console.error('Stream error:', error);
  // Cleanup resources
  stream.destroy();
});

stream.on('data', (chunk) => {
  try {
    processData(chunk);
  } catch (error) {
    console.error('Processing error:', error);
    stream.pause();
    // Handle error, decide whether to resume
  }
});
```

### 7. **Production Reliability**
```javascript
// Server should never crash due to file operations
const express = require('express');
const app = express();

app.get('/download/:file', (req, res) => {
  const filepath = './files/' + req.params.file;
  
  fs.access(filepath, fs.constants.R_OK, (error) => {
    if (error) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    const stream = fs.createReadStream(filepath);
    
    stream.on('error', (error) => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to download file' });
      }
    });
    
    res.download(filepath);
  });
});

app.listen(3000);
```

### 8. **Monitoring & Logging**
```javascript
const fs = require('fs');
const path = require('path');

class FileOperationLogger {
  static log(operation, filepath, success, error) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      operation,
      filepath,
      success,
      error: error ? error.message : null
    };
    
    console.log(JSON.stringify(logEntry));
    // Optionally write to a log file
  }
}

function safeDeleteFile(filepath) {
  try {
    fs.unlinkSync(filepath);
    FileOperationLogger.log('DELETE', filepath, true);
  } catch (error) {
    FileOperationLogger.log('DELETE', filepath, false, error);
  }
}
```

### Error Handling Checklist
✓ Always use try-catch for synchronous operations  
✓ Always check error parameter in callbacks  
✓ Use .catch() or try-catch with async/await  
✓Add error event listeners to streams  
✓ Log errors for debugging and monitoring  
✓ Provide user-friendly error messages  
✓ Implement fallback strategies  
✓ Clean up resources on errors  

---

## 8. What is the difference between writeFile and appendFile methods?

### writeFile vs appendFile

| Feature | writeFile | appendFile |
|---------|-----------|-----------|
| **Behavior** | Overwrites entire file | Adds to end of file |
| **Creates File** | Yes, if doesn't exist | Yes, if doesn't exist |
| **Existing Content** | Deleted | Preserved |
| **Use Case** | Save/replace data | Log entries, append records |
| **Performance** | Slightly faster | Slightly slower |

### writeFile Examples

```javascript
const fs = require('fs');

// Synchronous - overwrites file
fs.writeFileSync('data.txt', 'Hello World\n', 'utf8');

// Asynchronous - overwrites file
fs.writeFile('data.txt', 'Hello World\n', 'utf8', (error) => {
  if (error) throw error;
  console.log('File written');
});

// With Promise
fs.promises.writeFile('data.txt', 'Hello World\n', 'utf8')
  .then(() => console.log('File written'))
  .catch(error => console.error(error));
```

### appendFile Examples

```javascript
const fs = require('fs');

// Synchronous - appends to file
fs.appendFileSync('log.txt', 'Error: File not found\n', 'utf8');

// Asynchronous - appends to file
fs.appendFile('log.txt', 'Error: File not found\n', 'utf8', (error) => {
  if (error) throw error;
  console.log('Log entry added');
});

// With Promise
fs.promises.appendFile('log.txt', 'Error: File not found\n', 'utf8')
  .then(() => console.log('Log entry added'))
  .catch(error => console.error(error));
```

### Practical Comparison

```javascript
const fs = require('fs');

// Starting with empty file
fs.writeFileSync('example.txt', 'Line 1\n');
console.log(fs.readFileSync('example.txt', 'utf8'));
// Output: Line 1

// Using writeFile - overwrites
fs.writeFileSync('example.txt', 'Line 2\n');
console.log(fs.readFileSync('example.txt', 'utf8'));
// Output: Line 2 (Line 1 is GONE)

// Using appendFile - keeps existing content
fs.appendFileSync('example.txt', 'Line 3\n');
console.log(fs.readFileSync('example.txt', 'utf8'));
// Output: Line 2
//         Line 3
```

### Real-World Example: Logging System

```javascript
const fs = require('fs');
const path = require('path');

class Logger {
  constructor(logfile) {
    this.logfile = logfile;
    // Initialize log file (write mode)
    fs.writeFileSync(logfile, `Log started at ${new Date()}\n`);
  }

  log(level, message) {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] ${level}: ${message}\n`;
    
    // Append entries to existing log
    fs.appendFileSync(this.logfile, entry, 'utf8');
  }

  info(message) {
    this.log('INFO', message);
  }

  error(message) {
    this.log('ERROR', message);
  }

  warning(message) {
    this.log('WARNING', message);
  }
}

// Usage
const logger = new Logger('app.log');
logger.info('Application started');
logger.error('Database connection failed');
logger.warning('Low memory');

// app.log contents:
// Log started at Mon Feb 21 2026 10:30:00 GMT
// [2026-02-21T10:30:01.000Z] INFO: Application started
// [2026-02-21T10:30:02.000Z] ERROR: Database connection failed
// [2026-02-21T10:30:03.000Z] WARNING: Low memory
```

### Performance Consideration

```javascript
const fs = require('fs');

// For bulk writes - use writeFile (faster)
let data = '';
for (let i = 0; i < 1000; i++) {
  data += `Line ${i}\n`;
}
fs.writeFileSync('bulk.txt', data);

// For continuous logging - use appendFile
function logMessage(msg) {
  fs.appendFileSync('app.log', `${new Date().toISOString()}: ${msg}\n`);
}

setInterval(() => {
  logMessage('Heartbeat');
}, 1000);
```

### When to Use Each

**Use writeFile when:**
- Creating or replacing entire file contents
- Saving configuration/state
- Writing one-time data exports
- Overwriting temporary files

**Use appendFile when:**
- Writing logs
- Building files incrementally
- Appending user submissions
- Continuous data collection
- Keeping audit trails

---

## Summary Table

| Concept | Key Points |
|---------|-----------|
| **Sync vs Async** | Sync blocks, Async doesn't. Use Async for servers. |
| **Streams** | Use for large files, real-time processing, memory efficiency. |
| **UTF-8** | Converts binary bytes to readable text, supports all Unicode. |
| **Error Codes** | ENOENT (not found), EACCES (permission), EISDIR (is directory), etc. |
| **Delete Directory** | Use fs.rmSync() with recursive:true, or implement recursive deletion. |
| **Piping** | Connect stream output to input. Memory efficient, automatic backpressure. |
| **Error Handling** | Prevents crashes, preserves data, enables graceful degradation. |
| **writeFile vs appendFile** | writeFile overwrites, appendFile adds to end. |
